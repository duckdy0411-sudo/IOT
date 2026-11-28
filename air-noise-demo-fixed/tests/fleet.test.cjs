const test=require('node:test'),assert=require('node:assert/strict');
const {Fleet,STATIONS}=require('../middleware/fleet.cjs');
test('four stations have independent telemetry, commands, ACK and offline state',()=>{
 let now=Date.parse('2026-11-25T12:00:00+07:00');const sent=[],records=[];
 const f=new Fleet({clock:()=>now,record:r=>records.push(r),publish:(node,c)=>sent.push({node,c})});
 STATIONS.forEach((s,i)=>f.receive(s.id,'data',{node:s.id,noise:40+i*15}));
 assert.deepEqual(f.summary().map(s=>s.latest.noise),[40,55,70,85]);
 const c=f.get('N03').command('mute',{seconds:60});assert.equal(sent.at(-1).node,'N03');
 f.receive('N02','ack',{node:'N02',id:c.id,status:'applied'});assert.equal(c.status,'pending');
 f.receive('N03','ack',{node:'N03',id:c.id,status:'applied'});assert.equal(c.status,'applied');
 assert.throws(()=>f.receive('N01','data',{node:'N04',noise:99}));
 assert.equal(f.get('N01').latest.noise,40);assert.throws(()=>f.get('N05'));
 now+=31000;f.receive('N01','data',{node:'N01',noise:41});f.tick();
 assert(f.get('N01').online);assert(!f.get('N02').online);assert(!f.get('N03').online);
 assert(records.every(r=>/^N0[1-4]$/.test(r.node)));
});
test('red duration and recovery do not leak between stations',()=>{
 let now=Date.parse('2026-11-25T12:00:00+07:00');const f=new Fleet({clock:()=>now,record(){},publish(){}});
 for(let i=0;i<4;i++){f.receive('N01','data',{node:'N01',noise:75});f.receive('N02','data',{node:'N02',noise:40});now+=5000;}
 assert(f.get('N01').incident);assert.equal(f.get('N02').incident,null);
});
