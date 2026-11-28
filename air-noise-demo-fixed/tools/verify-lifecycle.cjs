// Run phases around manually stopping/restarting the real Wokwi simulator.
// Never starts a software device or fabricates a telemetry sample.
const fs=require('node:fs'),assert=require('node:assert/strict');
const file='data/verification/n01-lifecycle.json',base='http://127.0.0.1:8000',phase=process.argv[2];
fs.mkdirSync('data/verification',{recursive:true});
let report=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{device:'Wokwi ESP32 N01; manual simulator stop/start',results:[]};
const state=async()=>{const r=await fetch(base+'/api/state?node=N01');assert.equal(r.status,200);return r.json();};
async function until(fn,ms=90000){const end=Date.now()+ms;while(Date.now()<end){const s=await state();if(await fn(s))return s;await new Promise(r=>setTimeout(r,500));}throw Error('Timed out in '+phase);}
function pass(name,details){report.results.push({name,status:'PASS',at:new Date().toISOString(),...details});console.log('PASS',name);}
async function command(action,values={}){const r=await fetch(base+'/api/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({node:'N01',action,...values})});const c=await r.json();assert.equal(r.status,202,JSON.stringify(c));const s=await until(s=>s.commands.some(x=>x.id===c.id&&x.status==='applied'));assert(!s.commands.find(x=>x.id===c.id).device?.softwareDevice);return s;}
(async()=>{try{
 if(phase==='prepare'){
  report={device:'Wokwi ESP32 N01; manual simulator stop/start',results:[]};
  await until(s=>s.online&&Number.isFinite(s.latest?.uptimeMs)&&s.latest.deviceSource!=='software-device');
  await command('set_noise',{noise:40});await until(s=>!s.incident,45000);
  await command('set_noise',{noise:(await state()).limit+7});const s=await until(s=>!!s.incident,45000);
  report.incidentId=s.incident.id;report.before=s.latest;pass('Opened live incident before outage',{incidentId:report.incidentId});
 }else if(phase==='offline'){
  assert(report.incidentId,'Run prepare first');const s=await until(s=>!s.online&&s.incident?.interrupted,90000);
  const off=s.events.find(e=>e.type==='device_offline'&&e.at>=report.before.at);assert(off);assert(off.at-s.latest.at>30000);report.lastSample=s.latest;
  pass('Stopped Wokwi: offline after sample age >30 seconds and marked incident interrupted',{sampleAt:s.latest.at,offlineAt:off.at,elapsedMs:off.at-s.latest.at,incidentId:s.incident.id});
 }else if(phase==='restored'){
  const s=await state();assert.equal(s.online,false);assert.equal(s.latest.noise,report.lastSample.noise);assert.equal(s.incident.id,report.incidentId);assert(s.incident.interrupted);assert(s.incidents.some(x=>x.id===report.incidentId));
  pass('Middleware restart preserves last sample and incident as offline/interrupted',{incidentId:s.incident.id});
 }else if(phase==='reconnected'){
  const s=await until(s=>s.online&&s.events.some(e=>e.type==='device_reconnected'&&e.at>report.lastSample.at),120000);assert(Number.isFinite(s.latest.uptimeMs));
  await command('set_noise',{noise:40});const done=await until(s=>!s.incident&&s.incidents.some(x=>x.id===report.incidentId&&x.status==='recovered'),45000);
  const item=done.incidents.find(x=>x.id===report.incidentId);assert(item.interrupted);assert.equal(item.durationMs,null);
  pass('Wokwi reconnected, applied web input with ACK, recovered interrupted incident without invented duration',{incidentId:item.id,latest:done.latest});
 }else throw Error('Use prepare | offline | restored | reconnected');
}catch(e){report.results.push({name:phase,status:'FAIL',at:new Date().toISOString(),reason:e.message});console.error(e.message);process.exitCode=1;}
fs.writeFileSync(file,JSON.stringify(report,null,2));})();
