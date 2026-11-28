// Real public MQTT transport; software device deliberately replaces ESP32 here.
const {spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),mqtt=require('mqtt');
const root=path.resolve(__dirname,'..'),group=`noisewatch-test-${Date.now()}`,port=18080,dir=fs.mkdtempSync(path.join(os.tmpdir(),'noisewatch-test-')),base=`iot/${group}/airnoise/N01`;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let server,device;
async function until(fn,ms=15000){const end=Date.now()+ms;while(Date.now()<end){const r=await fn();if(r)return r;await sleep(250);}throw Error('Timed out');}
async function state(){try{return await(await fetch(`http://127.0.0.1:${port}/api/state`)).json();}catch{return null;}}
(async()=>{
 try{
 server=spawn(process.execPath,['middleware/server.cjs'],{cwd:root,env:{...process.env,PORT:String(port),MQTT_GROUP:group,DATA_DIR:dir},stdio:'pipe'});server.stderr.on('data',d=>process.stderr.write(d));
 await until(async()=>{const s=await state();return s?.subscribed;},25000);
 let noise=75,level=0,muted=false;const seen=new Map();
 device=mqtt.connect('mqtt://broker.hivemq.com:1883',{clientId:group});device.on('error',()=>{});
 device.on('message',(topic,p)=>{const c=JSON.parse(p);if(c.action==='set_alert')level=c.level;if(c.action==='mute')muted=true;if(c.action==='unmute')muted=false;seen.set(c.id,c);device.publish(`${base}/ack`,JSON.stringify({node:'N01',id:c.id,status:'applied',appliedLevel:level,muted,softwareDevice:true}));});
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Device MQTT timeout')),15000);device.once('connect',()=>device.subscribe(`${base}/command`,err=>{clearTimeout(t);err?reject(err):resolve();}));});
 const send=()=>device.publish(`${base}/data`,JSON.stringify({node:'N01',noise,simulated:true,appliedLevel:level,muted,controlSource:'software-device'}));
 send();await until(async()=>{const s=await state();return s?.commands.some(c=>c.action==='set_alert'&&c.status==='applied');});
 const r=await fetch(`http://127.0.0.1:${port}/api/command`,{method:'POST',body:JSON.stringify({action:'mute'})});assert.equal(r.status,202);const command=await r.json();
 await until(async()=>{const s=await state();return s?.commands.some(c=>c.id===command.id&&c.status==='applied');});assert(muted);
 for(let i=0;i<4;i++){await sleep(5000);send();}await until(async()=>{const s=await state();return s?.incident;});
 noise=40;send();for(let i=0;i<4;i++){await sleep(5000);send();}await until(async()=>{const s=await state();return s?.events.some(e=>e.type==='incident_recovered');});
 assert(fs.readFileSync(path.join(dir,'events.jsonl'),'utf8').includes('command_ack'));assert(fs.existsSync(path.join(dir,'samples.jsonl')));
 console.log('PASS: real MQTT uplink, automatic downlink + ACK, HTTP mute + ACK, sustained incident/recovery, durable JSONL. Device was software, not Wokwi.');
 }finally{device?.end(true);server?.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
