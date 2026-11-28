// Public MQTT transport with FOUR explicitly labelled software devices.
// This checks routing/API/storage; it does not claim four real Wokwi sessions.
const {spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),mqtt=require('mqtt');
const root=path.resolve(__dirname,'..'),group=`noisewatch-fleet-test-${Date.now()}`,port=18081,dir=fs.mkdtempSync(path.join(os.tmpdir(),'noisewatch-fleet-')),base=`iot/${group}/airnoise`;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let server;const devices=[],received=[];
async function until(fn,ms=25000){const end=Date.now()+ms;while(Date.now()<end){if(await fn())return;await sleep(200);}throw Error('Timed out');}
async function state(node='N01'){try{const r=await fetch(`http://127.0.0.1:${port}/api/state?node=${node}`);return r.ok?r.json():null;}catch{return null;}}
function start(){server=spawn(process.execPath,['middleware/node-red.cjs'],{cwd:root,env:{...process.env,PORT:String(port),NODE_RED_PORT:"1882",MQTT_GROUP:group,DATA_DIR:dir},stdio:'pipe'});server.stderr.on('data',d=>process.stderr.write(d));}
async function stop(){if(!server)return;const s=server;server=null;await new Promise(resolve=>{s.once('exit',resolve);s.kill();});}
(async()=>{try{
 fs.writeFileSync(path.join(dir,'telegram-outbox.json'),'{broken-outbox');
 fs.writeFileSync(path.join(dir,'events.jsonl'),[
  {id:'seed-incident',node:'N02',type:'incident_open',at:15000,startedAt:0,limit:68,peak:90},
  {node:'N02',type:'incident_recovered',incidentId:'seed-incident',at:40000,recoveredAt:25000,peak:90,durationMs:25000}
 ].map(e=>JSON.stringify(e)).join('\n')+'\n');
 start();await until(async()=> (await state())?.subscribed,35000);
 const backup=fs.readdirSync(dir).find(name=>name.startsWith('telegram-outbox.json.corrupt-'));
 assert(backup);assert.equal(fs.readFileSync(path.join(dir,backup),'utf8'),'{broken-outbox');
 for(let i=1;i<=4;i++){
  const node='N0'+i,device=mqtt.connect('mqtt://broker.hivemq.com:1883',{clientId:group+'-'+node,queueQoSZero:false});devices.push(device);device.on('error',()=>{});
  const d={node,noise:35+i*10,level:0,muted:false,inputSource:'potentiometer'};
  const send=()=>device.publish(`${base}/${node}/data`,JSON.stringify({node,noise:d.noise,simulated:true,appliedLevel:d.level,muted:d.muted,inputSource:d.inputSource,controlSource:'software-device'}));
  device.on('message',(_t,p)=>{const c=JSON.parse(p);assert.equal(c.node,node);received.push({node,c});if(c.action==='set_alert')d.level=c.level;if(c.action==='set_noise'){d.noise=c.noise;d.inputSource='web';}if(c.action==='mute')d.muted=true;if(c.action==='unmute')d.muted=false;device.publish(`${base}/${node}/ack`,JSON.stringify({node,id:c.id,status:'applied',muted:d.muted,appliedLevel:d.level,softwareDevice:true}));if(c.action==='set_noise')send();});
  await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Device connect timeout '+node)),20000);device.once('connect',()=>device.subscribe(`${base}/${node}/command`,err=>{clearTimeout(timeout);err?reject(err):resolve();}));});send();device._sample=send;
 }
 await until(async()=> (await state())?.stations.every(s=>s.online));
 async function cmd(node,action,values={}){const r=await fetch(`http://127.0.0.1:${port}/api/command`,{method:'POST',body:JSON.stringify({node,action,...values})});assert.equal(r.status,202);const c=await r.json();await until(async()=> (await state(node))?.commands.some(x=>x.id===c.id&&x.status==='applied'));
  // ACK can arrive before the following telemetry packet; verify both independently.
  if(action==='set_noise')await until(async()=>{const s=await state(node);return s?.latest?.noise===values.noise&&s.latest.inputSource==='web';});
  return c;}
 for(let i=1;i<=4;i++)await cmd('N0'+i,'set_noise',{noise:40+i});
 for(let i=1;i<=4;i++){const s=await state('N0'+i);assert.equal(s.latest.noise,40+i);assert(s.events.every(e=>e.node==='N0'+i));assert(s.commands.every(c=>c.node==='N0'+i));}
 await cmd('N03','mute');assert(received.filter(r=>r.c.action==='mute').every(r=>r.node==='N03'));
 const invalid=await fetch(`http://127.0.0.1:${port}/api/command`,{method:'POST',body:JSON.stringify({node:'N05',action:'mute'})});assert.equal(invalid.status,400);
 // Payload identity cannot impersonate another station via the wrong topic.
 devices[0].publish(`${base}/N01/data`,JSON.stringify({node:'N04',noise:109}));await sleep(500);assert.equal((await state('N01')).latest.noise,41);
 const csv=await(await fetch(`http://127.0.0.1:${port}/api/export.csv?node=N02`)).text();const rows=csv.trim().split('\n').slice(1);assert(rows.length);assert(rows.every(r=>r.trim().endsWith(',N02')));
 const incidentCsv=await(await fetch(`http://127.0.0.1:${port}/api/incidents.csv?node=N02`)).text();assert(incidentCsv.includes('seed-incident'));assert(incidentCsv.includes('recovered'));assert.equal((await state('N01')).incidents.length,0);assert((await state('N02')).incidents.some(x=>x.id==='seed-incident'));
 const realState=async()=>{const r=await fetch(`http://127.0.0.1:${port}/api/real/state?node=N01`);return r.json();};
 assert.equal((await realState()).latest,null);
 // Protocol probe only: this is software pretending to declare physical input, not a sensor test.
 devices[0].publish(`iot/${group}/airnoise-real/N01/data`,JSON.stringify({node:'N01',noise:72,simulated:false,inputSource:'sensor'}));
 await until(async()=>(await realState()).latest?.noise===72);
 assert.equal((await state('N01')).latest.noise,41);
 devices[0].publish(`iot/${group}/airnoise-real/N01/data`,JSON.stringify({node:'N01',noise:109,simulated:true}));await sleep(500);
 assert.equal((await realState()).latest.noise,72);
 const edit=await fetch(`http://127.0.0.1:${port}/api/real/command`,{method:'POST',body:JSON.stringify({node:'N01',action:'set_noise',noise:100})});assert.equal(edit.status,400);
 const realEventIds=(await realState()).events.map(e=>e.id);assert(realEventIds.length);
 await stop();start();await until(async()=>!!(await state()));
 assert.equal((await realState()).latest.noise,72);assert.equal((await realState()).online,false);
 assert.deepEqual((await realState()).events.map(e=>e.id),realEventIds);
 for(let i=1;i<=4;i++){const s=await state('N0'+i);assert.equal(s.latest.noise,40+i);assert.equal(s.online,false);assert(s.series.length);assert(s.events.length);}
 assert((await state('N02')).incidents.some(x=>x.id==='seed-incident'&&x.status==='recovered'));
 console.log('PASS: corrupt Telegram outbox recovery, 4 MQTT devices, isolated commands/ACK/events, topic guard, station CSV, incident history/CSV, separate real-input topic and persisted readings/events after restart. All devices/probes were SOFTWARE.');
 }finally{for(const d of devices)d.end(true);await stop();}})().catch(e=>{console.error(e);process.exitCode=1;});
