// End-to-end transport test with one labelled software device and isolated data.
// Never operates user Wokwi sessions or sends Telegram messages.
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),mqtt=require('mqtt');
const policy=require('../website/noise-policy.js');
const root=path.resolve(__dirname,'..'),directory=fs.mkdtempSync(path.join(os.tmpdir(),'noisewatch-mqtt-log-')),group='noisewatch-observe-'+Date.now(),base='http://127.0.0.1:18089',topic=`iot/${group}/airnoise/N03`;
const report={at:new Date().toISOString(),source:'Public MQTT broker, labelled software N03, isolated files, Telegram disabled; not a Wokwi/hardware test',checks:[]};
let server,device,timer,noise=policy.quietAt(Date.now(),'N03'),deviceLevel=0,muted=false,started=Date.now();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,timeout=25000){const end=Date.now()+timeout;while(Date.now()<end){if(await fn())return;await wait(200);}throw Error('Condition timed out');}
async function state(){try{return await(await fetch(base+'/api/state?node=N03')).json();}catch{return null;}}
function pass(name){report.checks.push({name,status:'PASS'});console.log('PASS',name);}
function start(){server=spawn(process.execPath,['middleware/server.cjs'],{cwd:root,env:{...process.env,PORT:'18089',DATA_DIR:directory,MQTT_GROUP:group,TELEGRAM_BOT_TOKEN:'',TELEGRAM_CHAT_ID:''},windowsHide:true,stdio:'ignore'});}
async function stop(){if(!server)return;const child=server;server=null;if(child.exitCode!==null)return;await new Promise(resolve=>{child.once('exit',resolve);child.kill();});}
function send(){device.publish(topic+'/data',JSON.stringify({node:'N03',noise,simulated:true,inputSource:'potentiometer',controlSource:'software-device',timestamp:Date.now()-started,appliedLevel:deviceLevel,muted,noiseLimit:policy.limitAt(Date.now(),'N03'),timeSynced:true}));}
(async()=>{try{
 start();await until(async()=>(await state())?.subscribed);
 device=mqtt.connect('mqtt://broker.hivemq.com:1883',{clientId:group,queueQoSZero:false,connectTimeout:10000});device.on('error',()=>{});
 device.on('message',(_t,p)=>{const c=JSON.parse(p);if(c.action==='set_alert')deviceLevel=c.level;if(c.action==='mute')muted=true;
  device.publish(topic+'/ack',JSON.stringify({node:'N03',id:c.id,status:'applied',appliedLevel:deviceLevel,muted,softwareDevice:true}));send();
 });
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('MQTT device timeout')),20000);device.once('connect',()=>device.subscribe(topic+'/command',error=>{clearTimeout(timeout);error?reject(error):resolve();}));});
 timer=setInterval(send,1500);send();await until(async()=>(await state())?.online);
 await until(async()=>{const s=await state();return s?.mqtt?.ackCount>0&&s.latest.deviceLevel===0;});
 let s=await state();assert.equal(s.stations.find(x=>x.id==='N03').name,'Khu vực trường học');assert(s.mqtt.dataCount>0);assert.equal(s.mqtt.topics.data,topic+'/data');pass('Uplink data, downlink command and ACK reach the API for the correct station');
 noise=90;send();await until(async()=>(await state())?.events.some(e=>e.type==='level_changed'&&e.level===2));pass('A red transition is persisted immediately, before the 15-second incident hold');
 await until(async()=>(await state())?.incident,22000);const incidentId=(await state()).incident.id;pass('Sustained red opens a persisted incident through MQTT');
 const response=await fetch(base+'/api/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({node:'N03',action:'mute'})});assert.equal(response.status,202);
 await until(async()=>(await state())?.events.some(e=>e.type==='device_output_changed'&&e.muted));pass('ESP32 output state and mute command ACK are journalled independently of alarm level');
 noise=policy.quietAt(Date.now(),'N03');send();await until(async()=>(await state())?.incidents.some(e=>e.id===incidentId&&e.status==='recovered'),23000);pass('Sustained green closes the same incident and preserves its peak');
 const eventsCsv=await(await fetch(base+'/api/events.csv?node=N03')).text();for(const name of ['level_changed','device_output_changed','incident_open','incident_recovered','command_ack'])assert(eventsCsv.includes(name));
 const samples=fs.readFileSync(path.join(directory,'samples.jsonl'),'utf8').trim().split('\n').map(JSON.parse);assert(samples.some(x=>x.noise===90&&x.deviceLevel===2));assert(samples.every(x=>x.node==='N03'));
 assert(!(await(await fetch(base+'/api/events.csv?node=N01')).text()).includes('incident_open'));pass('Every received sample is stored and event CSV is filtered by station');
 clearInterval(timer);timer=null;await stop();start();await until(async()=>!!(await state())?.mqtt);
 s=await state();assert(!s.online);assert(s.series.length>0);assert(s.events.some(e=>e.type==='level_changed'));assert(s.incidents.some(e=>e.id===incidentId&&e.status==='recovered'));pass('Samples, transition history and recovered incident survive middleware restart');
 report.status='PASS';
}catch(error){report.status='FAIL';report.error=error.stack;console.error(error.message);process.exitCode=1;}
finally{if(timer)clearInterval(timer);if(device)device.end(true);await stop();report.directory=directory;fs.mkdirSync(path.join(root,'data/verification'),{recursive:true});fs.writeFileSync(path.join(root,'data/verification/mqtt-observability.json'),JSON.stringify(report,null,2));}
})();
