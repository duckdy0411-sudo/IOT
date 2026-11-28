const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const policy=require('../website/noise-policy.js'),{Engine}=require('../middleware/engine.cjs');
const at=time=>Date.parse('2026-11-28T'+time+'+07:00');
const expected={N01:[68,68,58],N02:[55,50,45],N03:[50,45,40],N04:[50,45,40]};
test('QCVN reference schedules use the correct source, zone and Vietnam time boundaries for all four stations',()=>{
 for(const [node,values]of Object.entries(expected))for(const [time,band]of [['00:00:00',2],['05:59:59',2],['06:00:00',0],['17:59:59',0],['18:00:00',1],['21:59:59',1],['22:00:00',2],['23:59:59',2]])assert.equal(policy.limitAt(at(time),node),values[band],node+' '+time);
 assert.equal(policy.referenceAt(at('12:00:00'),'N01').table,5);assert.equal(policy.referenceAt(at('12:00:00'),'N02').zone,'B');assert.equal(policy.referenceAt(at('12:00:00'),'N03').zone,'A');assert(policy.referenceAt(at('12:00:00'),'N04').baseOnly);
 assert.throws(()=>policy.limitAt(at('12:00:00'),'N05'));
});
test('browser and server read the same legal schedules and quiet presets remain green in every period',()=>{
 const context={window:{},Date,Intl};vm.createContext(context);vm.runInContext(fs.readFileSync('website/noise-policy.js','utf8'),context);
 for(const [node,values]of Object.entries(expected))for(const [i,time]of ['12:00:00','19:00:00','23:00:00'].entries()){
  assert.equal(context.window.NoiseWatchPolicy.limitAt(at(time),node),values[i]);assert(policy.quietAt(at(time),node)<values[i]-5);
 }
});
test('equal readings are classified by station profile and commands carry the correct per-station reference',()=>{
 const actual=[];
 for(const node of Object.keys(expected)){
  const records=[],sent=[],e=new Engine({node,clock:()=>at('12:00:00'),record:r=>records.push(r),publish:c=>sent.push(c)});
  e.sample({node,noise:52,simulated:true});actual.push(e.latest.level);
  assert.equal(sent[0].limit,expected[node][0]);assert.equal(e.latest.reference.limit,expected[node][0]);assert.equal(e.snapshot().reference.table,node==='N01'?5:1);
  assert(records.find(r=>r.type==='sample').reference.profile);
 }
 assert.deepEqual(actual,[0,1,2,2]);
});
