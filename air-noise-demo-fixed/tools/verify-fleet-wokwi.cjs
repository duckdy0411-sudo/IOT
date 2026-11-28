// Requires four real Wokwi projects; never starts software stand-ins.
const fs=require('node:fs'),assert=require('node:assert/strict');const base='http://localhost:8000',results=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function state(node='N01'){return (await fetch(`${base}/api/state?node=${node}`)).json();}
async function until(fn,ms=30000){const end=Date.now()+ms;while(Date.now()<end){const value=await fn();if(value)return value;await sleep(500);}throw Error('Condition timed out');}
function pass(name,details={}){results.push({name,status:'PASS',at:new Date().toISOString(),...details});console.log('PASS',name);}
async function cmd(node,action,values={}){
 const r=await fetch(base+'/api/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({node,action,...values})});const c=await r.json();if(!r.ok)throw Error(c.error);
 const applied=await until(async()=>{const s=await state(node);const command=s.commands.find(x=>x.id===c.id);if(['timeout','failed','rejected'].includes(command?.status))throw Error(`${node}/${action}: ${command.status}`);return command?.status==='applied'?command:null;});
 assert.equal(applied.device.node,node);assert(!applied.device.softwareDevice);return applied;
}
(async()=>{try{
 console.log('Waiting for all four Wokwi stations...');
 const s=await until(async()=>{const s=await state();return s.stations.every(x=>x.online&&Number.isFinite(x.latest.uptimeMs)&&x.latest.deviceSource!=='software-device')?s:null;},180000);
 pass('Four Wokwi stations online',{nodes:s.stations.map(x=>x.id)});
 const targets={N01:40,N02:(await state('N02')).limit-3,N03:(await state('N03')).limit+7,N04:30};
 for(const [node,noise]of Object.entries(targets)){await cmd(node,'set_noise',{noise});await until(async()=>{const s=await state(node);return s.latest.noise===noise&&s.latest.inputSource==='web';});pass(`${node} applied individual noise ${noise}`);}
 const current=await state();for(const station of current.stations)assert.equal(station.latest.noise,targets[station.id]);pass('No cross-station noise changes');
 const mute=await cmd('N03','mute');assert(mute.device.muted);await until(async()=> (await state('N03')).latest.muted);
 for(const node of ['N01','N02','N04'])assert.equal((await state(node)).latest.muted,false);pass('Mute affects only N03');
 await cmd('N03','unmute');pass('N03 unmute ACK');
 for(const node of Object.keys(targets))await cmd(node,'set_noise',{noise:30});pass('Restored all four to quiet 30 dB');
 }catch(e){console.error(e);results.push({name:'Four Wokwi live check',status:'FAIL',reason:e.message});process.exitCode=1;}
 fs.writeFileSync('data/fleet-wokwi-verification.json',JSON.stringify({device:'Four Wokwi ESP32 simulations',results},null,2));
})();
