(()=>{
'use strict';
const $=id=>document.getElementById(id),{HoldAlarm,MicrophoneReader}=window.NoiseWatchMic;
const nodes=Object.fromEntries(['N01','N02','N03','N04'].map(id=>[id,{alarm:new HoldAlarm(),latest:null,series:[],incidents:[],current:null,peak:-100}]));
let selected='N01',captureNode=null,requestedNode=null,captureState='stopped',lastAlarmSound=-Infinity,statusMessage='Bấm Bật mic rồi cho phép trình duyệt truy cập micro.';
const picker=window.NoiseWatchStations.create({containerId:'stations',onChange:node=>{
 requestedNode=null;reader.stop('Đã đổi trạm và dừng mic. Bấm Bật mic để thu cho trạm mới.');selected=node;$('micThreshold').value=nodes[node].alarm.threshold;$('thresholdStatus').textContent='';render();
}});selected=picker.value;
const time=at=>new Date(at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
function interrupt(node){
 if(!node)return;const n=nodes[node];if(n.current){n.current.status='interrupted';n.current.endedAt=Date.now();n.current=null;}n.alarm.reset();
}
const reader=new MicrophoneReader({onState:(state,message)=>{
 if(state==='stopped'||state==='error'){interrupt(captureNode);captureNode=null;lastAlarmSound=-Infinity;}
 if(state==='requesting')captureNode=requestedNode;
 captureState=state;statusMessage=message;render();
},onSample:sample=>{
 const node=captureNode;if(!node||node!==selected)return;
 const n=nodes[node],at=Date.now(),result=n.alarm.sample(sample.dbfs,sample.monotonicAt);
 if(result.interrupted&&n.current){n.current.status='interrupted';n.current.endedAt=at;n.current=null;}
 if(result.triggered){
  n.current={id:crypto.randomUUID(),node,startedAt:at-result.elapsedMs,alertedAt:at,peak:result.peak,threshold:n.alarm.threshold,status:'active'};
  n.incidents.unshift(n.current);n.incidents.splice(50);
 }
 if(result.active&&$('soundEnabled').checked&&sample.monotonicAt-lastAlarmSound>=6000){playSound();lastAlarmSound=sample.monotonicAt;}
 if(result.recovered||result.interrupted){reader.stopBeep();lastAlarmSound=-Infinity;}
 if(!result.active)lastAlarmSound=-Infinity;
 if(n.current)n.current.peak=Math.max(n.current.peak,sample.dbfs);
 if(result.recovered&&n.current){n.current.status='recovered';n.current.endedAt=at;n.current=null;}
 n.latest={node,at,dbfs:sample.dbfs,threshold:n.alarm.threshold,overMs:result.elapsedMs,active:result.active,clipped:sample.clipped};
 n.peak=Math.max(n.peak,sample.dbfs);
 if(!n.series.length||at-n.series.at(-1).at>=1000||result.triggered||result.recovered||result.interrupted){n.series.push(n.latest);n.series=n.series.slice(-180);}
 render();
}});
function playSound(){
 const played=reader.beep();
 $('soundStatus').textContent=played?'Đã phát tín hiệu bíp. Nếu chưa nghe, kiểm tra âm lượng Windows, loa/tai nghe và tab có bị tắt tiếng không.':'Chưa phát được âm báo. Hãy dừng và bật mic lại, rồi bấm Thử loa.';
 return played;
}
function chart(n){
 const canvas=$('trend'),w=canvas.getBoundingClientRect().width,h=220,dpr=devicePixelRatio||1;canvas.width=w*dpr;canvas.height=h*dpr;
 const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);ctx.font='12px Segoe UI';const y=v=>190-(v+100)*1.6;
 for(let v=-100;v<=0;v+=20){ctx.strokeStyle='#e3ebef';ctx.beginPath();ctx.moveTo(40,y(v));ctx.lineTo(w-8,y(v));ctx.stroke();ctx.fillStyle='#496372';ctx.fillText(String(v),3,y(v)+4);}
 ctx.setLineDash([5,5]);ctx.strokeStyle='#b44a36';ctx.beginPath();ctx.moveTo(40,y(n.alarm.threshold));ctx.lineTo(w-8,y(n.alarm.threshold));ctx.stroke();ctx.setLineDash([]);
 ctx.strokeStyle='#087f73';ctx.beginPath();n.series.forEach((r,i)=>{const x=40+i*(w-50)/Math.max(1,n.series.length-1);i?ctx.lineTo(x,y(r.dbfs)):ctx.moveTo(x,y(r.dbfs));});ctx.stroke();
}
function render(){
 const n=nodes[selected],d=n.latest,running=captureState==='running'&&captureNode===selected,requesting=captureState==='requesting';
 $('stationName').textContent=selected+' · '+picker.stations.find(s=>s.id===selected).name;
 if($('micStatus').textContent!==statusMessage)$('micStatus').textContent=statusMessage;$('startMic').disabled=running||requesting;$('stopMic').disabled=!running&&!requesting;
 $('testSound').disabled=!running;
 $('noise').textContent=d?d.dbfs.toFixed(1):'—';$('signalMeter').value=running&&d?d.dbfs:-100;
 $('freshness').textContent=d?'Mẫu cuối: '+time(d.at)+(running?'':' · đã dừng thu'):'Chưa có số đo';
 $('peak').textContent=d?'Đỉnh RMS trong tab: '+n.peak.toFixed(1)+' dBFS'+(running&&d.clipped?' · Có dấu hiệu bão hòa tín hiệu':''):'Chưa có đỉnh tín hiệu';
 $('readingCard').className='reading '+(!running?'inactive':n.alarm.active?'alerting':n.alarm.overSince!==null?'waiting':'');
 $('level').textContent=!running?(d?'Đã dừng mic':'Chưa bật mic'):!d?'Đang chờ tín hiệu mic':n.alarm.active?'Cảnh báo: đạt/vượt ngưỡng đủ 5 giây':n.alarm.overSince!==null?'Đang vượt ngưỡng · chờ đủ 5 giây':'Dưới ngưỡng cảnh báo';
 $('holdProgress').value=running&&d&&n.alarm.overSince!==null?Math.min(5,d.overMs/1000):0;
 $('holdText').textContent=running&&n.alarm.overSince!==null?'Đạt/vượt '+n.alarm.threshold+' dBFS: '+(d.overMs/1000).toFixed(1)+' / 5,0 giây.':'Đạt/vượt ngưỡng liên tục đủ 5 giây mới cảnh báo. Dưới ngưỡng sẽ tính lại từ đầu.';
 $('alarm').hidden=!running||!n.alarm.active;
 const alarmText=running&&n.alarm.active?'CẢNH BÁO '+selected+': mức mic ≥ '+n.alarm.threshold+' dBFS liên tục ít nhất 5 giây.':'';
 if($('alarm').textContent!==alarmText)$('alarm').textContent=alarmText;
 picker.update(picker.stations,(_site,station)=>{const data=nodes[station.id].latest;return data?data.dbfs.toFixed(1)+' dBFS'+(captureState==='running'&&captureNode===station.id?' · đang thu':' · đã dừng'):'Chưa thu mic';});
 $('exportMic').disabled=!n.series.length;$('micIncidents').replaceChildren();
 for(const item of n.incidents){const tr=document.createElement('tr');for(const v of [time(item.startedAt),time(item.alertedAt),item.peak.toFixed(1),item.threshold,({active:'Đang vượt ngưỡng',recovered:'Đã xuống dưới ngưỡng',interrupted:'Gián đoạn / đã dừng'})[item.status]]){const td=document.createElement('td');td.textContent=String(v);tr.append(td);}$('micIncidents').append(tr);}
 chart(n);
}
$('startMic').addEventListener('click',()=>{requestedNode=selected;$('thresholdStatus').textContent='';reader.start();});
$('stopMic').addEventListener('click',()=>{requestedNode=null;reader.stop();});
$('testSound').addEventListener('click',()=>playSound());
$('soundEnabled').addEventListener('change',()=>{reader.stopBeep();lastAlarmSound=-Infinity;$('soundStatus').textContent=$('soundEnabled').checked?'Đã bật âm báo. Bấm Thử loa để kiểm tra.':'Đã tắt tiếng bíp. Cảnh báo đỏ vẫn hoạt động.';});
$('applyThreshold').addEventListener('click',()=>{
 const n=nodes[selected],value=$('micThreshold').valueAsNumber;
 if(!Number.isFinite(value)||value< -90||value>0){$('thresholdStatus').textContent='Hãy nhập ngưỡng từ −90 đến 0 dBFS.';return;}
 reader.stopBeep();lastAlarmSound=-Infinity;interrupt(selected);n.alarm.setThreshold(value);if(n.latest)n.latest={...n.latest,threshold:value,overMs:0,active:false};$('thresholdStatus').textContent='Đã đặt '+value+' dBFS; bắt đầu tính lại 5 giây từ mẫu tiếp theo.';render();
});
$('exportMic').addEventListener('click',()=>{
 const n=nodes[selected];if(!n.series.length)return;
 const csv='node,time_utc,source,dbfs_rms,threshold_dbfs,over_ms,alert_active\r\n'+n.series.map(r=>[r.node,new Date(r.at).toISOString(),'laptop-microphone',r.dbfs.toFixed(2),r.threshold,Math.round(r.overMs),r.active].join(',')).join('\r\n');
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.href=url;a.download='noisewatch-mic-'+selected+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&['running','requesting'].includes(captureState)){requestedNode=null;reader.stop('Đã dừng mic khi rời tab. Bấm Bật mic để tiếp tục.');}});
window.addEventListener('pagehide',()=>reader.stop());window.addEventListener('resize',()=>chart(nodes[selected]));render();
})();
