// Observe a manual Wokwi N04 stop/start without fabricating telemetry.
const fs=require('node:fs'),assert=require('node:assert/strict');
const path='data/verification/four-station-outage.json',phase=process.argv[2];
const state=async()=>{const r=await fetch('http://127.0.0.1:8000/api/state?node=N04');assert.equal(r.status,200);return r.json();};
async function until(fn,ms=120000){const end=Date.now()+ms;while(Date.now()<end){const s=await state();if(fn(s))return s;await new Promise(r=>setTimeout(r,500));}throw Error('Timed out: '+phase);}
let report=fs.existsSync(path)?JSON.parse(fs.readFileSync(path,'utf8')):{device:'Four running Wokwi ESP32 stations',results:[]};
function pass(name,details={}){report.results.push({name,status:'PASS',at:new Date().toISOString(),...details});console.log('PASS',name);}
(async()=>{try{
 if(phase==='prepare'){
  const s=await until(s=>s.stations.every(x=>x.online&&Number.isFinite(x.latest?.uptimeMs)&&x.latest.deviceSource!=='software-device'));
  report={device:'Four running Wokwi ESP32 stations',results:[],before:Object.fromEntries(s.stations.map(x=>[x.id,x.latest.at]))};pass('All four Wokwi stations online before stopping N04');
 }else if(phase==='offline'){
  assert(report.before,'Run prepare first');
  const s=await until(s=>!s.online&&s.stations.filter(x=>x.id!=='N04').every(x=>x.online&&x.latest.at>report.before[x.id]));
  report.offlineAt=Date.now();report.samples=Object.fromEntries(s.stations.map(x=>[x.id,{at:x.latest.at,online:x.online,uptimeMs:x.latest.uptimeMs}]));
  pass('N04 offline while N01 N02 N03 remain online with newer samples',{stations:report.samples});
  const later=await until(s=>!s.online&&s.stations.filter(x=>x.id!=='N04').every(x=>x.online&&x.latest.at>report.samples[x.id].at));
  pass('Other three stations continue publishing during N04 outage',{samples:Object.fromEntries(later.stations.filter(x=>x.id!=='N04').map(x=>[x.id,x.latest.at]))});
 }else if(phase==='reconnected'){
  assert(report.offlineAt,'Run offline first');const s=await until(s=>s.online&&s.latest.at>report.offlineAt&&s.stations.every(x=>x.online));
  pass('N04 reconnected and all four Wokwi stations online',{at:s.latest.at,uptimeMs:s.latest.uptimeMs});
 }else throw Error('Use prepare | offline | reconnected');
}catch(e){report.results.push({name:phase,status:'FAIL',reason:e.message,at:new Date().toISOString()});console.error(e.message);process.exitCode=1;}
fs.mkdirSync('data/verification',{recursive:true});fs.writeFileSync(path,JSON.stringify(report,null,2));})();
