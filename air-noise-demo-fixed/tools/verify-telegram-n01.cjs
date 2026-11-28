// Uses the running Wokwi N01 and configured personal Telegram destination.
// Does not start fake devices or print credentials.
const fs=require('node:fs'),assert=require('node:assert/strict');
const base='http://127.0.0.1:8000',results=[],startedAt=Date.now();
const state=async()=>{const r=await fetch(base+'/api/state?node=N01');assert.equal(r.status,200);return r.json();};
async function until(fn,label,timeout=120000){const end=Date.now()+timeout;while(Date.now()<end){const s=await state();if(fn(s))return s;await new Promise(r=>setTimeout(r,500));}throw Error('Timed out: '+label);}
function pass(name,details={}){results.push({name,status:'PASS',at:new Date().toISOString(),...details});console.log('PASS',name);}
async function command(noise){const r=await fetch(base+'/api/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({node:'N01',action:'set_noise',noise})});const c=await r.json();assert.equal(r.status,202,c.error);const s=await until(s=>s.commands.some(x=>x.id===c.id&&x.status==='applied'),'ESP32 ACK',25000);const applied=s.commands.find(x=>x.id===c.id);assert(!applied.device?.softwareDevice);return s;}
(async()=>{try{
 console.log('Waiting for live Wokwi N01 and Telegram configuration...');
 const initial=await until(s=>s.online&&s.broker&&s.subscribed,'N01 online');assert(initial.telegram?.enabled,'Telegram is not configured');assert(Number.isFinite(initial.latest.uptimeMs));assert.notEqual(initial.latest.deviceSource,'software-device');
 await command(40);await until(s=>!s.incident&&s.latest.noise===40,'baseline recovery');pass('N01 baseline green, ESP32 ACK');
 const redAt=Date.now();await command((await state()).limit+7);
 const red=await until(s=>s.incident&&s.incident.at>=redAt,'sustained red incident');const id=red.incident.id;pass('Sustained red incident opened',{incidentId:id});
 const notified=await until(s=>s.telegram.items.some(x=>x.id===id&&x.status==='sent'),'Telegram red delivery');
 pass('Telegram API accepted red alert',{incidentId:id,sentAt:notified.telegram.items.find(x=>x.id===id).sentAt});
 await command(40);const green=await until(s=>!s.incident&&s.incidents.some(x=>x.id===id&&x.status==='recovered'),'green recovery');pass('N01 sustained green recovered',{incidentId:id});
 const done=await until(s=>s.telegram.items.some(x=>x.incidentId===id&&x.id!==id&&x.status==='sent'),'Telegram recovery delivery');
 const messages=done.telegram.items.filter(x=>x.incidentId===id);assert.equal(messages.length,2);assert(messages.every(x=>x.status==='sent'));pass('Telegram API accepted recovery; one opening and one recovery notification',{incidentId:id,messages:messages.map(x=>({id:x.id,sentAt:x.sentAt,status:x.status,attempts:x.attempts}))});
}catch(e){results.push({name:'Telegram N01 live test',status:'FAIL',at:new Date().toISOString(),reason:e.message});console.error(e.message);process.exitCode=1;}
fs.mkdirSync('data/verification',{recursive:true});const file='data/verification/telegram-n01-'+startedAt+'.json';fs.writeFileSync(file,JSON.stringify({device:'Running Wokwi ESP32 N01',deliveryEvidence:'Telegram Bot API accepted messages; user must confirm phone display',results},null,2));console.log('Evidence:',file);
})();
