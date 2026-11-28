(function(root){
'use strict';
function signalLevel(samples){
 if(!samples?.length)throw Error('Thiếu mẫu âm thanh');
 let sum=0,peak=0;
 for(const value of samples){if(!Number.isFinite(value))throw Error('Mẫu âm thanh không hợp lệ');sum+=value;peak=Math.max(peak,Math.abs(value));}
 const mean=sum/samples.length;let energy=0;for(const value of samples)energy+=(value-mean)**2;
 const rms=Math.sqrt(energy/samples.length);
 return {rms,dbfs:Math.max(-100,Math.min(0,20*Math.log10(Math.max(rms,1e-5)))),clipped:peak>=0.995};
}
class HoldAlarm{
 constructor({threshold=-25,holdMs=5000,maxGapMs=1000}={}){
  if(!Number.isFinite(threshold)||threshold< -90||threshold>0)throw Error('Ngưỡng phải từ −90 đến 0 dBFS');
  Object.assign(this,{threshold,holdMs,maxGapMs});this.reset();
 }
 reset(){this.overSince=null;this.lastAt=null;this.active=false;this.peak=-100;}
 setThreshold(value){if(!Number.isFinite(value)||value< -90||value>0)throw Error('Ngưỡng phải từ −90 đến 0 dBFS');this.threshold=value;this.reset();}
 sample(dbfs,now){
  if(!Number.isFinite(dbfs)||dbfs< -100||dbfs>0||!Number.isFinite(now))throw Error('Mức âm thanh hoặc thời gian không hợp lệ');
  const gap=this.lastAt!==null&&(now-this.lastAt>this.maxGapMs||now<this.lastAt),interrupted=gap&&this.active;
  if(gap)this.reset();this.lastAt=now;
  const over=dbfs>=this.threshold;let triggered=false,recovered=false;
  if(over){
   if(this.overSince===null){this.overSince=now;this.peak=dbfs;}
   this.peak=Math.max(this.peak,dbfs);
   if(!this.active&&now-this.overSince>=this.holdMs){this.active=true;triggered=true;}
  }else{recovered=this.active;this.overSince=null;this.active=false;this.peak=-100;}
  return {dbfs,over,elapsedMs:this.overSince===null?0:now-this.overSince,active:this.active,triggered,recovered,interrupted,peak:this.peak};
 }
}
class MicrophoneReader{
 constructor({mediaDevices=root.navigator?.mediaDevices,AudioContext=root.AudioContext||root.webkitAudioContext,onSample=()=>{},onState=()=>{},clock=()=>root.performance.now(),setTimer=(fn,ms)=>root.setInterval(fn,ms),clearTimer=id=>root.clearInterval(id)}={}){
  Object.assign(this,{mediaDevices,AudioContext,onSample,onState,clock,setTimer,clearTimer});this.generation=0;this.context=null;this.stream=null;this.timer=null;this.source=null;this.analyser=null;this.tones=new Set();
 }
 async start(){
  this.stop();const generation=++this.generation;
  if(!this.mediaDevices?.getUserMedia||!this.AudioContext){this.onState('error','Trình duyệt chưa hỗ trợ mic ở trang này. Hãy mở bằng Chrome/Edge tại localhost hoặc HTTPS.');return false;}
  this.onState('requesting','Đang chờ bạn cho phép dùng mic…');
  let context,stream;
  try{
   context=new this.AudioContext();this.context=context;await context.resume();
   if(generation!==this.generation)return false;
   stream=await this.mediaDevices.getUserMedia({audio:{channelCount:{ideal:1},echoCancellation:{ideal:false},noiseSuppression:{ideal:false},autoGainControl:{ideal:false}},video:false});
   if(generation!==this.generation){stream.getTracks().forEach(track=>track.stop());return false;}
   this.stream=stream;this.source=context.createMediaStreamSource(stream);this.analyser=context.createAnalyser();this.analyser.fftSize=8192;this.source.connect(this.analyser);
   const samples=new Float32Array(this.analyser.fftSize);
   for(const track of stream.getAudioTracks()){
    track.addEventListener('ended',()=>{if(generation===this.generation)this.stop('Mic đã ngắt kết nối. Bấm Bật mic để thử lại.');});
    track.addEventListener('mute',()=>{if(generation===this.generation)this.stop('Mic bị tạm ngắt. Bấm Bật mic để bắt đầu lại chuỗi đo.');});
   }
   context.onstatechange=()=>{if(generation===this.generation&&context.state!=='running')this.stop('Âm thanh bị tạm dừng. Bấm Bật mic để đo lại.');};
   this.timer=this.setTimer(()=>{
    if(generation!==this.generation)return;
    if(context.state!=='running'||stream.getAudioTracks().some(track=>track.readyState!=='live'||track.muted)){this.stop('Mic đã ngừng cung cấp âm thanh. Bấm Bật mic để đo lại.');return;}
    try{this.analyser.getFloatTimeDomainData(samples);this.onSample({...signalLevel(samples),monotonicAt:this.clock()});}
    catch{this.stop('Không đọc được tín hiệu mic. Bấm Bật mic để thử lại.');}
   },100);
   this.onState('running','Đang thu từ '+(stream.getAudioTracks()[0]?.label||'mic laptop'));return true;
  }catch(error){
   if(generation!==this.generation)return false;
   this.stop();const messages={NotAllowedError:'Chưa được cấp quyền mic. Hãy cho phép micro trong trình duyệt rồi thử lại.',NotFoundError:'Không tìm thấy micro. Kiểm tra thiết bị âm thanh của laptop.',NotReadableError:'Không mở được micro. Kiểm tra mic hoặc ứng dụng khác đang sử dụng.'};
   this.onState('error',messages[error.name]||'Không thể bật mic. Kiểm tra thiết bị và quyền truy cập rồi thử lại.');return false;
  }finally{
   if(generation!==this.generation&&context&&context!==this.context&&context.state!=='closed')await context.close().catch(()=>{});
  }
 }
 stop(message='Đã dừng mic.'){
  this.stopBeep();
  this.generation++;if(this.timer!==null){this.clearTimer(this.timer);this.timer=null;}
  this.source?.disconnect();this.analyser?.disconnect();this.source=null;this.analyser=null;
  const stream=this.stream,context=this.context;this.stream=null;this.context=null;
  if(context)context.onstatechange=null;
  stream?.getTracks().forEach(track=>track.stop());if(context&&context.state!=='closed')context.close().catch(()=>{});
  this.onState('stopped',message);
 }
 stopBeep(){
  for(const {tone,gain}of this.tones){try{tone.stop();}catch{}try{tone.disconnect();gain.disconnect();}catch{}}
  this.tones.clear();
 }
 beep(){
  const context=this.context;if(!context||context.state!=='running')return false;
  this.stopBeep();
  const tones=[];
  try{
   for(const offset of [0]){
    const tone=context.createOscillator(),gain=context.createGain(),at=context.currentTime+offset;
    const item={tone,gain};tones.push(item);this.tones.add(item);tone.frequency.value=880;
    gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(0.18,at+0.03);gain.gain.setValueAtTime(0.18,at+4.9);gain.gain.linearRampToValueAtTime(0,at+5);
    tone.connect(gain);gain.connect(context.destination);tone.start(at);tone.stop(at+5);tone.onended=()=>{tone.disconnect();gain.disconnect();this.tones.delete(item);};
   }
   return true;
  }catch{
   for(const {tone,gain}of tones){try{tone.stop();}catch{}try{tone.disconnect();gain.disconnect();}catch{}}
   this.tones.clear();return false;
  }
 }
}
const api={signalLevel,HoldAlarm,MicrophoneReader};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NoiseWatchMic=api;
})(typeof window==='undefined'?globalThis:window);
