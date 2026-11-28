const test=require('node:test'),assert=require('node:assert/strict');const {Engine,limitAt,classify}=require('../middleware/engine.cjs');
function fixture(){let now=Date.parse('2026-11-20T12:00:00+07:00');const events=[],sent=[];const e=new Engine({clock:()=>now,publish:c=>sent.push(c),record:r=>events.push(r)});return {e,events,sent,advance:ms=>{now+=ms;},sample:noise=>e.sample({node:'N01',noise,simulated:true})};}
test('Vietnam time and color boundaries',()=>{for(const [h,l]of [[5,58],[6,68],[21,68],[22,58]])assert.equal(limitAt(Date.parse(`2026-11-20T${String(h).padStart(2,'0')}:00:00+07:00`)),l);assert.equal(classify(62.9,68),0);assert.equal(classify(63,68),1);assert.equal(classify(68,68),1);assert.equal(classify(68.1,68),2);});
test('15 second sustained exceedance and recovery',()=>{const f=fixture();f.sample(75);f.advance(10000);f.sample(75);assert.equal(f.e.incident,null);f.sample(65);f.advance(5000);f.sample(75);for(let i=0;i<3;i++){f.advance(5000);f.sample(75);}assert(f.e.incident);f.sample(45);for(let i=0;i<3;i++){f.advance(5000);f.sample(45);}assert.equal(f.e.incident,null);assert.equal(f.events.filter(e=>e.type==='incident_recovered').length,1);});
test('ACK correlation, timeout and reconnect',()=>{const f=fixture();f.sample(70);const c=f.e.command('mute',{seconds:60});f.e.ack({id:c.id,node:'N02',status:'applied'});assert.equal(c.status,'pending');f.e.ack({id:c.id,node:'N01',status:'applied'});assert.equal(c.status,'applied');f.e.command('unmute');f.advance(10001);f.e.tick();assert(f.events.some(e=>e.type==='command_timeout'));f.advance(30000);f.e.tick();assert.equal(f.e.online,false);assert.throws(()=>f.e.command('mute'));f.sample(45);assert(f.events.some(e=>e.type==='device_reconnected'));});
test('offline gap resets continuity; reject invalid noise',()=>{const f=fixture();assert.throws(()=>f.sample(NaN));f.sample(75);f.advance(40000);f.sample(75);assert.equal(f.e.incident,null);});
test('incident retains the peak before the hold period completes',()=>{const f=fixture();f.sample(95);f.advance(5000);f.sample(75);f.advance(10000);f.sample(75);assert.equal(f.e.incident.peak,95);});
test('commands reject stale telemetry even before the periodic tick',()=>{const f=fixture();f.sample(40);f.advance(31000);assert.throws(()=>f.e.command('mute'));});
test('data gap marks open incident and prevents an invented duration',()=>{const f=fixture();f.sample(80);f.advance(15000);f.sample(80);assert(f.e.incident);f.advance(31000);f.e.tick();assert(f.e.incident.interrupted);f.sample(40);f.advance(15000);f.sample(40);const recovered=f.events.find(x=>x.type==='incident_recovered');assert.equal(recovered.interrupted,true);assert.equal(recovered.durationMs,null);});
test('restored incident resumes as offline with interrupted continuity',()=>{const f=fixture();f.sample(80);f.advance(15000);f.sample(80);const saved=f.e.snapshot(),restored=fixture();restored.e.restore(saved);assert.equal(restored.e.online,false);assert(restored.e.incident.interrupted);assert.equal(restored.e.overSince,null);assert(restored.events.some(e=>e.type==='incident_interrupted'));});
test('failed downlink does not discard a valid reading or block incident detection',()=>{let now=0;const records=[];const e=new Engine({clock:()=>now,record:r=>records.push(r),publish(){throw Error('Disconnected');}});e.sample({node:'N01',noise:80});now=15000;e.sample({node:'N01',noise:80});assert(e.incident);assert.equal(e.latest.noise,80);assert(records.some(x=>x.type==='command_failed'));});

test('every received sample is recorded and brief level/output changes are journalled before the incident hold',()=>{
 const f=fixture();const send=(noise,appliedLevel,muted=false)=>f.e.sample({node:'N01',noise,appliedLevel,muted,noiseLimit:68,timeSynced:true,timestamp:1000});
 send(40,0);f.advance(2000);send(65,1);f.advance(2000);send(80,2);f.advance(2000);send(80,2,true);f.advance(2000);send(40,0);
 assert.equal(f.events.filter(x=>x.type==='sample').length,5);assert.deepEqual(f.events.filter(x=>x.type==='level_changed').map(x=>x.level),[0,1,2,0]);
 assert(f.events.some(x=>x.type==='device_output_changed'&&x.muted));assert.equal(f.e.incident,null);assert.equal(f.e.latest.deviceLimit,68);assert(f.e.latest.timeSynced);
});

test('ESP32 uptime reset interrupts a pending exceedance rather than adding time across boots',()=>{
 const f=fixture();const send=timestamp=>f.e.sample({node:'N01',noise:80,timestamp});send(20000);f.advance(14000);send(34000);f.advance(2000);send(1000);
 assert.equal(f.events.filter(x=>x.type==='device_restart').length,1);assert.equal(f.e.incident,null);
 f.advance(15000);send(16000);assert(f.e.incident);
});
