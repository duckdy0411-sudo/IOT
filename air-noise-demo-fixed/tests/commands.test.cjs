const test=require('node:test'),assert=require('node:assert/strict');
const {commandRequest}=require('../middleware/commands.cjs');
test('web simulated noise is bounded and numeric',()=>{
 for(const n of [30,65.5,110])assert.equal(commandRequest({action:'set_noise',noise:n}).values.noise,n);
 for(const n of [29,111,NaN,Infinity,'70',null])assert.throws(()=>commandRequest({action:'set_noise',noise:n}));
 assert.deepEqual(commandRequest({action:'use_sensor'}),{action:'use_sensor',values:{}});
});
