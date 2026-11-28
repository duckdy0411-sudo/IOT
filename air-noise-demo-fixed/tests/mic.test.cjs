const test=require('node:test'),assert=require('node:assert/strict');
const {signalLevel,HoldAlarm,MicrophoneReader}=require('../website/mic-core.js');
const settle=()=>new Promise(r=>setImmediate(r));
function deferred(){let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};}
test('mic RMS uses PCM amplitude, removes DC and labels silence at the display floor',()=>{
 assert.equal(signalLevel(new Float32Array(128)).dbfs,-100);
 const half=signalLevel(Float32Array.from([0.5,-0.5,0.5,-0.5]));assert(Math.abs(half.dbfs-(-6.0205999))<1e-6);assert.equal(half.clipped,false);
 assert.equal(signalLevel(Float32Array.from([0.3,0.3,0.3,0.3])).dbfs,-100);
 assert.equal(signalLevel(Float32Array.from([1,-1])).clipped,true);
 assert.throws(()=>signalLevel([NaN]));assert.throws(()=>signalLevel([]));
});
test('mic alarm triggers only after five continuous seconds at or above threshold, once per episode',()=>{
 const alarm=new HoldAlarm({threshold:-25});let alerts=0;
 for(let at=0;at<5000;at+=100){const r=alarm.sample(-25,at);assert(!r.triggered);assert(!r.active);}
 let r=alarm.sample(-25,5000);assert(r.triggered&&r.active);alerts++;
 for(let at=5100;at<=8000;at+=100)if(alarm.sample(-20,at).triggered)alerts++;
 assert.equal(alerts,1);r=alarm.sample(-25.01,8100);assert(r.recovered);assert(!r.active);
 for(let at=8200;at<13200;at+=100)assert(!alarm.sample(-15,at).triggered);
 assert(alarm.sample(-15,13200).triggered);
});
test('short loud bursts, capture gaps and backwards clocks cannot accumulate into a five second alarm',()=>{
 const alarm=new HoldAlarm();for(let at=0;at<=4000;at+=100)alarm.sample(-10,at);
 alarm.sample(-50,4100);assert.equal(alarm.sample(-10,4200).elapsedMs,0);
 assert(!alarm.sample(-10,10000).triggered);assert.equal(alarm.overSince,10000);
 assert(!alarm.sample(-10,9000).triggered);assert.equal(alarm.overSince,9000);
 for(let at=9100;at<=14000;at+=100)alarm.sample(-10,at);assert(alarm.active);
 const r=alarm.sample(-10,16000);assert(r.interrupted);assert(!r.active);assert.equal(r.elapsedMs,0);
});
test('changing mic threshold clears the previous hold and rejects invalid settings',()=>{
 const alarm=new HoldAlarm();for(let at=0;at<=4900;at+=100)alarm.sample(-10,at);
 alarm.setThreshold(-20);assert.equal(alarm.sample(-10,5000).elapsedMs,0);assert(!alarm.active);
 assert.throws(()=>alarm.setThreshold(-100));assert.throws(()=>alarm.setThreshold(NaN));assert.equal(alarm.threshold,-20);
});
function capture({permission,fail}={}){
 const track={label:'Test input',readyState:'live',muted:false,handlers:{},stop(){this.readyState='ended';},addEventListener(k,fn){this.handlers[k]=fn;}};
 const stream={getTracks:()=>[track],getAudioTracks:()=>[track]};const contexts=[],states=[],samples=[],timers=new Map();let next=0,constraints;
 class AudioContext{
  constructor(){this.state='suspended';this.currentTime=0;contexts.push(this);}async resume(){this.state='running';}async close(){this.state='closed';}
  createMediaStreamSource(){return {connect(){},disconnect(){}};}
  createAnalyser(){return {fftSize:0,disconnect(){},getFloatTimeDomainData(a){for(let i=0;i<a.length;i++)a[i]=i%2?0.5:-0.5;}};}
 }
 const reader=new MicrophoneReader({AudioContext,mediaDevices:{async getUserMedia(c){constraints=c;if(fail)throw Object.assign(Error('private details'),{name:fail});if(permission)return permission.promise;return stream;}},onState:(state,message)=>states.push({state,message}),onSample:s=>samples.push(s),clock:()=>1000,setTimer:fn=>{timers.set(++next,fn);return next;},clearTimer:id=>timers.delete(id)});
 return {reader,stream,track,contexts,states,samples,timers,get constraints(){return constraints;}};
}
test('mic capture requests audio only, reads actual PCM and releases tracks, timer and context on stop',async()=>{
 const x=capture();assert(await x.reader.start());assert.equal(x.samples.length,0);assert.equal(x.constraints.video,false);assert.equal(x.constraints.audio.autoGainControl.ideal,false);
 [...x.timers.values()][0]();assert.equal(x.samples.length,1);assert(Math.abs(x.samples[0].dbfs+6.0206)<1e-5);
 x.reader.stop();assert.equal(x.track.readyState,'ended');assert.equal(x.contexts[0].state,'closed');assert.equal(x.timers.size,0);assert.equal(x.reader.stream,null);
});
test('cancelled permission prompt cannot start a late stream or leak the mic',async()=>{
 const permission=deferred(),x=capture({permission});const pending=x.reader.start();await settle();x.reader.stop();permission.resolve(x.stream);
 assert.equal(await pending,false);assert.equal(x.track.readyState,'ended');assert.equal(x.contexts[0].state,'closed');assert.equal(x.timers.size,0);assert(!x.states.some(s=>s.state==='running'));
});
test('permission denial closes the audio context and reports a usable message without exposing error details',async()=>{
 const x=capture({fail:'NotAllowedError'});assert.equal(await x.reader.start(),false);assert.equal(x.contexts[0].state,'closed');assert.equal(x.states.at(-1).state,'error');assert.match(x.states.at(-1).message,/quyền mic/);assert(!x.states.at(-1).message.includes('private details'));
});
test('a disconnected or suspended mic stops capture instead of extending the alarm timer',async()=>{
 const x=capture();await x.reader.start();x.track.handlers.ended();assert.equal(x.reader.stream,null);assert.equal(x.timers.size,0);
 const y=capture();await y.reader.start();y.contexts[0].state='suspended';y.contexts[0].onstatechange();assert.equal(y.track.readyState,'ended');assert.equal(y.timers.size,0);
});

test('alarm audio uses an audible envelope and a playback failure never stops microphone capture',async()=>{
 const x=capture();await x.reader.start();const context=x.contexts[0],gains=[],starts=[],stops=[];
 context.createGain=()=>({gain:{setValueAtTime(v){gains.push(v);},linearRampToValueAtTime(v){gains.push(v);}},connect(){},disconnect(){}});
 context.createOscillator=()=>({frequency:{},connect(){},disconnect(){},start(at){starts.push(at);},stop(at){stops.push(at);}});
 assert.equal(x.reader.beep(),true);assert.equal(starts.length,1);assert(gains.includes(0.18));assert.equal(stops[0]-starts[0],5);assert.equal(x.reader.tones.size,1);x.reader.stopBeep();assert.equal(x.reader.tones.size,0);
 context.createOscillator=()=>{throw Error('audio output unavailable');};
 assert.equal(x.reader.beep(),false);assert.equal(x.track.readyState,'live');assert.equal(x.timers.size,1);
 [...x.timers.values()][0]();assert.equal(x.samples.length,1);
 x.reader.stop();assert.equal(x.reader.beep(),false);
});
