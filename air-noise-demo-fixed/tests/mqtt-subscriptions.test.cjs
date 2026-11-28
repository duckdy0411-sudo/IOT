const test=require('node:test'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events');
const {monitorSubscriptions}=require('../middleware/mqtt-subscriptions.cjs');
test('every reconnect forces a real subscription instead of accepting MQTT.js cached empty grants',()=>{
 const client=new EventEmitter(),calls=[],states=[],topics=['group/+/data','group/+/ack'];client.subscribe=(request,callback)=>calls.push({request,callback});
 monitorSubscriptions(client,topics,s=>states.push(s));client.emit('connect');assert.equal(calls[0].request.resubscribe,true);
 calls[0].callback(null,topics.map(topic=>({topic,qos:0})));assert(states.at(-1).subscribed);
 client.emit('close');assert(!states.at(-1).broker);client.emit('connect');assert.equal(calls.length,2);assert.equal(calls[1].request.resubscribe,true);
 calls[1].callback(null,topics.map(topic=>({topic,qos:0})));assert(states.at(-1).subscribed);
});
test('rejected or incomplete SUBACK retries and stale acknowledgements cannot revive an offline client',()=>{
 const client=new EventEmitter(),calls=[],states=[],timers=new Map(),topics=['a','b'];let id=0;
 client.subscribe=(request,callback)=>calls.push(callback);
 monitorSubscriptions(client,topics,s=>states.push(s),{setTimer:fn=>{timers.set(++id,fn);return id;},clearTimer:key=>timers.delete(key)});
 client.emit('connect');calls[0](null,[]);assert(!states.at(-1).subscribed);assert.equal(timers.size,1);
 const retry=[...timers.values()][0];timers.clear();retry();calls[1](null,[{topic:'a',qos:0},{topic:'b',qos:128}]);assert(!states.at(-1).subscribed);
 client.emit('close');assert.equal(timers.size,0);calls[1](null,topics.map(topic=>({topic,qos:0})));assert(!states.at(-1).broker);
});
