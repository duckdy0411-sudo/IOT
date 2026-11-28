// Run only with the real Wokwi N01 already running; no software device is started.
const assert=require('node:assert/strict'),fs=require('node:fs');
const base='http://localhost:8000',results=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function state(){const r=await fetch(base+'/api/state');if(!r.ok)throw Error('Middleware unavailable');return r.json();}
async function until(check,timeout=20000){const end=Date.now()+timeout;while(Date.now()<end){const s=await state();if(check(s))return s;await sleep(500);}throw Error('Condition timed out');}
function pass(name,details={}){results.push({name,status:'PASS',at:new Date().toISOString(),...details});console.log('PASS',name);}
async function command(action,values={}){
 const r=await fetch(base+'/api/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...values})});const c=await r.json();if(!r.ok)throw Error(c.error);
 const s=await until(s=>s.commands.some(x=>x.id===c.id&&x.status==='applied'));
 const ack=s.commands.find(x=>x.id===c.id);assert(!ack.device?.softwareDevice);return ack;
}
(async()=>{let error;
 try{
  console.log('Waiting for Wokwi N01 telemetry (keep the Wokwi tab visible)...');
  const s=await until(s=>s.online&&s.broker&&s.subscribed,90000);assert(Number.isFinite(s.latest.uptimeMs),'Expected firmware millis telemetry');assert.notEqual(s.latest.deviceSource,'software-device');
  await command('set_noise',{noise:40});await until(s=>s.latest.noise===40&&s.latest.inputSource==='web'&&s.latest.deviceLevel===0);pass('Web input 40 dB / green / ACK');
  // Clear any incident left open by a previous manual demonstration first.
  await until(s=>!s.incident,35000);
  const limit=(await state()).limit;await command('set_noise',{noise:limit-3});await until(s=>s.latest.noise===limit-3&&s.latest.deviceLevel===1);pass('Yellow near reference / ACK');
  await command('set_noise',{noise:75});const red=await until(s=>s.latest.noise===75&&s.latest.deviceLevel===2);pass('Red 75 dB / ACK');
  const incident=await until(s=>s.incident&&s.incident.startedAt>=red.latest.at-10000,35000);pass('Sustained exceedance opened incident',{incidentId:incident.incident.id});
  const mute=await command('mute');assert.equal(mute.device.muted,true);
  await until(s=>s.latest.muted&&s.latest.deviceLevel===2);pass('Mute command acknowledged; red alert maintained');
  // Timer uses simulated ESP32 millis, which can advance slower than wall clock.
  console.log('Waiting for automatic unmute at 60 seconds of ESP32 simulation time...');
  await until(s=>s.latest.at>mute.ackAt+5000&&!s.latest.muted&&s.latest.deviceLevel===2,110000);pass('Automatic unmute after device timer');
  await command('set_noise',{noise:40});await until(s=>!s.incident&&s.events.some(e=>e.type==='incident_recovered'&&e.incidentId===incident.incident.id),35000);pass('Green sustained recovery logged');
  await command('use_sensor');await until(s=>s.latest.inputSource==='potentiometer');pass('Return to Wokwi potentiometer');
  await command('set_noise',{noise:40});await until(s=>s.latest.noise===40&&s.latest.inputSource==='web');pass('Restored quiet web input 40 dB');
  const csv=await fetch(base+'/api/export.csv');assert.equal(csv.status,200);assert((await csv.text()).includes(`40,${(await state()).limit},0`));pass('Persistent sample export CSV');
 }catch(e){error=e;results.push({name:'Live Wokwi check',status:'FAIL',reason:e.message});console.error(e);}
 const report=JSON.stringify({device:'Wokwi ESP32 N01 (not software stand-in)',results},null,2);
 fs.mkdirSync('data/verification',{recursive:true});fs.writeFileSync('data/verification/n01-'+Date.now()+'.json',report);
 fs.writeFileSync('data/wokwi-verification.json',report);
 if(error)process.exitCode=1;
})();
