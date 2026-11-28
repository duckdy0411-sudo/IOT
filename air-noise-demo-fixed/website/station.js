(()=>{
const $=id=>document.getElementById(id),labels=['Xanh · Trong vùng vận hành','Vàng · Gần mốc tham chiếu','Đỏ · Vượt mốc tham chiếu'],colors=['green','yellow','red'];
let snapshot=null,busy=false;
let selectedNode='N01',syncInput=true,viewEpoch=0;
let queuedNoise=null,noiseTimer=null,noiseSending=false,pendingNoiseRequest=null;
const picker=window.NoiseWatchStations.create({containerId:'fleet',className:'station-card',onChange:selectStation});
selectedNode=picker.value;
function emptyState(){return {node:selectedNode,online:false,latest:null,series:[],commands:[],events:[],stations:picker.stations,limit:null,incidents:[]};}
function selectStation(node){
 queuedNoise=null;clearTimeout(noiseTimer);noiseTimer=null;selectedNode=node;viewEpoch++;syncInput=true;
 render(emptyState());$('connection').textContent='Đang tải dữ liệu '+node+'…';$('commandResult').textContent='Đang xem trạm '+node;refresh();
}
const time=ms=>new Date(ms).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
const eventNames={device_online:'Trạm đã kết nối',device_reconnected:'Trạm kết nối lại',device_offline:'Mất tín hiệu',device_restart:'ESP32 khởi động lại / đặt lại uptime',level_changed:'Thay đổi mức cảnh báo',device_output_changed:'ESP32 đổi trạng thái đầu ra',incident_open:'Mở cảnh báo kéo dài',incident_recovered:'Phục hồi',incident_interrupted:'Gián đoạn dữ liệu sự cố',command_sent:'Gửi lệnh',command_ack:'Thiết bị xác nhận',command_timeout:'Lệnh hết thời gian chờ',command_failed:'Gửi lệnh thất bại'};
function row(table,values){const tr=document.createElement('tr');for(const value of values){const td=document.createElement('td');td.textContent=String(value??'—');tr.append(td);}table.append(tr);return tr;}
function draw(){if(!snapshot)return;const canvas=$('trend'),rect=canvas.getBoundingClientRect(),dpr=devicePixelRatio||1;canvas.width=rect.width*dpr;canvas.height=230*dpr;const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);const w=rect.width,h=230,p=30,rows=snapshot.series;ctx.font='11px Segoe UI';for(let v=30;v<=110;v+=20){const y=h-p-(v-30)/80*(h-2*p);ctx.strokeStyle='#e5ebef';ctx.beginPath();ctx.moveTo(p,y);ctx.lineTo(w-p,y);ctx.stroke();ctx.fillStyle='#657a8a';ctx.fillText(v,2,y+4);}for(const key of ['noise','limit']){ctx.strokeStyle=key==='noise'?'#d98c22':'#c14949';ctx.setLineDash(key==='limit'?[5,5]:[]);ctx.beginPath();rows.forEach((r,i)=>{const x=p+i*(w-2*p)/Math.max(1,rows.length-1),y=h-p-(r[key]-30)/80*(h-2*p);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}ctx.setLineDash([]);}
function render(s){snapshot=s;const d=s.latest,online=s.online;
 window.NoiseWatchPolicy.renderReference('referenceDetails',selectedNode);
 document.querySelectorAll('[data-action]').forEach(b=>{if(b.dataset.action==='set_noise'&&b.dataset.noise!==undefined){const quiet=window.NoiseWatchPolicy.quietAt(Date.now(),selectedNode);b.dataset.noise=String(quiet);b.textContent='Xanh · '+quiet;}});
 $('stationName').textContent=`${selectedNode} · ${picker.stations.find(x=>x.id===selectedNode)?.name||''}`;
 picker.update(s.stations,site=>site?.online&&site.latest?`${site.latest.noise.toFixed(1)} dB* · ${labels[site.latest.level]}`:site?.latest?'Mất tín hiệu':'Chưa chạy trạm');
 if(syncInput){selectNoise(d?.noise??40);syncInput=!d;}
 $('noiseSlider').disabled=$('noiseNumber').disabled=!online||!s.broker||!s.subscribed||busy;
 $('exportCsv').href=`/api/export.csv?node=${selectedNode}`;
 $('exportIncidents').href=`/api/incidents.csv?node=${selectedNode}`;
 $('incidentCount').textContent=`${s.incidentTotal??0} sự cố của ${selectedNode} · hiển thị ${s.incidents?.length??0} sự cố gần nhất`;
 $('incidentRows').replaceChildren();
 for(const item of s.incidents??[]){const status=item.status==='recovered'?'Đã phục hồi':item.status==='open'?'Đang theo dõi':'Chưa có kết quả cuối';const tr=row($('incidentRows'),[item.id.slice(0,8),Number.isFinite(item.startedAt)?time(item.startedAt):'—',item.peak===undefined?'—':Number(item.peak).toFixed(1),item.limit??'—',status+(item.interrupted?' · gián đoạn':''),Number.isFinite(item.recoveredAt)?time(item.recoveredAt):'—',item.status==='open'?'Đang theo dõi':item.interrupted?'Không đủ dữ liệu':Number.isFinite(item.durationMs)?(item.durationMs/1000).toFixed(1)+' giây':'—']);}
 for(const [index,item] of (s.incidents??[]).entries()){const td=document.createElement('td'),a=document.createElement('a');a.textContent='In / PDF';a.href='/api/incident-report?node='+selectedNode+'&id='+encodeURIComponent(item.id);a.target='_blank';a.rel='noopener';td.append(a);$('incidentRows').children[index].append(td);}
 $('telegramStatus').textContent=s.telegram?.enabled?'Đã cấu hình gửi tin nhắn riêng. Xem kết quả từng tin bên dưới.':'Chưa cấu hình Telegram — chưa gửi thông báo thật.';
 $('telegramRows').replaceChildren();for(const n of s.telegram?.items??[])row($('telegramRows'),[time(n.at),n.incidentId.slice(0,8),({sent:'Đã gửi',queued:'Đang chờ / thử lại',failed:'Gửi thất bại — kiểm tra cấu hình'})[n.status]+(n.error?' · '+n.error:'')]);
 $('connection').textContent=!s.broker?'MQTT chưa kết nối':!s.subscribed?'MQTT đang đăng ký':online?`${selectedNode} đang hoạt động`:`Chờ / mất tín hiệu ${selectedNode}`;
 $('connection').className=`pill ${online?'green':''}`;$('noise').textContent=d?d.noise.toFixed(1):'—';$('limit').textContent=s.limit??'—';$('clock').textContent=time(Date.now())+' · Giờ Việt Nam';
 $('level').textContent=d?labels[d.level]+(online?'':' · MẪU CŨ, TRẠM OFFLINE'):'Chờ ESP32 gửi dữ liệu';$('noiseCard').className=online&&d?colors[d.level]:'';
 $('device').textContent=online?'Đang hoạt động':'Chưa có / mất tín hiệu';$('freshness').textContent=d?`Mẫu cuối: ${time(d.at)} (${Math.floor((Date.now()-d.at)/1000)} giây trước)`:'Chưa có mẫu';
 $('controlSource').textContent=d?`${d.deviceSource==='software-device'?'THIẾT BỊ GIẢ NODE.JS':d.simulated?'ESP32 báo dữ liệu mô phỏng':'Nguồn đo chưa xác minh'} · điều khiển: ${d.deviceSource} · LED báo về: ${d.deviceLevel??'—'}`:'';
 $('brokerDetail').textContent=`Nhóm MQTT: ${s.group}${s.brokerError?' · '+s.brokerError:''}`;
 const m=s.mqtt;
 $('mqttConnection').textContent=!s.broker?'Chưa kết nối broker MQTT':!s.subscribed?'Đã kết nối broker, đang đăng ký topic':`Đã kết nối và đăng ký nhận tin${m?' tại '+m.host+':'+m.port:''}`;
 $('mqttGuide').textContent=online?`${selectedNode} đang gửi số đo. Web tự cập nhật mỗi giây; ESP32 gửi mẫu khoảng 2 giây/lần.`:`${selectedNode} chưa có mẫu mới. Mở thư mục 4-tram-wokwi/${selectedNode} trong VS Code và chạy Wokwi: Start Simulator. Firmware và server phải dùng cùng MQTT_GROUP.`;
 $('mqttTopics').textContent=m?`Dữ liệu lên: ${m.topics.data}\nLệnh xuống: ${m.topics.command}\nXác nhận: ${m.topics.ack}`:'Chưa có thông tin MQTT. Nếu server đang chạy bản cũ, khởi động lại npm start.';
 $('mqttPackets').textContent=m?`Từ khi server khởi động: ${m.dataCount} gói số đo, ${m.ackCount} gói ACK của ${selectedNode}. Mẫu mới nhất: ${m.lastDataAt?time(m.lastDataAt):'chưa nhận trong phiên server này'}.`:'Chưa có bộ đếm gói tin.';
 $('exportEvents').href='/api/events.csv?node='+selectedNode;
 $('telemetryRows').replaceChildren();for(const sample of (s.series??[]).slice(-20).reverse())row($('telemetryRows'),[time(sample.at),selectedNode,Number(sample.noise).toFixed(1),sample.limit,labels[sample.level],['Xanh','Vàng','Đỏ'][sample.deviceLevel]??'Chưa báo',sample.muted?'Tạm tắt':sample.deviceLevel===0?'Tắt':sample.deviceLevel===1?'Nhịp chậm':sample.deviceLevel===2?'Nhịp nhanh':'Chưa báo',sample.inputSource==='web'?'Web':'Biến trở',Number.isFinite(sample.uptimeMs)?(sample.uptimeMs/1000).toFixed(1)+' s':'—']);
 $('muteState').textContent=d?(d.muted?'Thiết bị báo: còi đang tạm tắt':'Thiết bị báo: còi được phép hoạt động'):'';
 $('inputSource').textContent=d?`Nguồn input ESP32 báo về: ${d.inputSource==='web'?'WEB · đang giữ mức mô phỏng đã đặt':'BIẾN TRỞ WOKWI'}${online?'':' · dữ liệu cũ, trạm offline'}`:'Đang chờ dữ liệu từ trạm.';
 $('incident').textContent=s.incident?`Đang có cảnh báo từ ${time(s.incident.startedAt)}`:'Chưa có cảnh báo kéo dài đang mở.';
 document.querySelectorAll('[data-action]').forEach(b=>b.disabled=busy||!online||!s.broker||!s.subscribed);
 $('commands').replaceChildren();for(const c of s.commands)row($('commands'),[time(c.issuedAt),c.action,c.automatic?'Tự động':'Người dùng',({pending:'Chờ ACK',applied:'ESP32 đã thực thi',rejected:'ESP32 từ chối',timeout:'Không có ACK',failed:'Gửi thất bại'})[c.status]||c.status]);
 $('events').replaceChildren();for(const e of s.events.slice(0,80))row($('events'),[time(e.at),eventNames[e.type]||e.type,e.command?`${e.command.action} · ${e.command.id.slice(0,8)} · ${e.command.status}`:e.type==='device_output_changed'?`${e.noise} dB* · LED ${['xanh','vàng','đỏ'][e.deviceLevel]??'chưa báo'} · còi ${e.muted?'tạm tắt':'được phép'} · input ${e.inputSource}`:e.noise!==undefined?`${e.noise} dB* / mốc ${e.limit} · ${labels[e.level]??''}`:selectedNode]);draw();
}
async function refresh(){const node=selectedNode,epoch=viewEpoch;try{const r=await fetch('/api/state?node='+node,{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const s=await r.json();if(s.node!==node)throw Error('Sai trạm');if(node===selectedNode&&epoch===viewEpoch)render(s);}catch(e){if(node!==selectedNode||epoch!==viewEpoch)return;$('connection').textContent='Không kết nối được middleware — mở Mo-Airwatch.vbs';document.querySelectorAll('[data-action]').forEach(b=>b.disabled=true);$('noiseSlider').disabled=$('noiseNumber').disabled=true;}}
function selectNoise(value){$('noiseSlider').value=value;$('noiseNumber').value=value;$('noiseOutput').textContent=Number(value).toFixed(1)+' dB*';}
async function sendQueuedNoise(){
 noiseTimer=null;
 if(noiseSending||busy||queuedNoise===null)return;
 const {noise:n,node}=queuedNoise;queuedNoise=null;
 if(node!==selectedNode||!snapshot?.online||snapshot.node!==node||!snapshot.broker||!snapshot.subscribed){$('commandResult').textContent='Trạm chưa kết nối, chưa gửi được mức dB.';return;}
 noiseSending=true;
 try{
  const r=await (pendingNoiseRequest=fetch('/api/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({node,action:'set_noise',noise:n})}));
  const c=await r.json();if(!r.ok)throw Error(c.error);
  if(node===selectedNode)$('commandResult').textContent=`Đang cập nhật ${n.toFixed(1)} dB* xuống ${node}.`;
 }catch(e){if(node===selectedNode)$('commandResult').textContent=e.message;}
 finally{noiseSending=false;if(queuedNoise!==null&&!noiseTimer)noiseTimer=setTimeout(sendQueuedNoise,120);}
}
function queueNoise(n){if(!Number.isFinite(n)||n<30||n>110)return;selectNoise(n);queuedNoise={noise:n,node:selectedNode};if(!noiseTimer&&!noiseSending)noiseTimer=setTimeout(sendQueuedNoise,120);}
$('noiseSlider').addEventListener('input',()=>queueNoise(Number($('noiseSlider').value)));
$('noiseNumber').addEventListener('input',()=>{const n=$('noiseNumber').valueAsNumber;if(Number.isFinite(n)&&n>=30&&n<=110)queueNoise(n);});
document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',async()=>{if(b.dataset.action==='set_noise'){queueNoise(b.dataset.noise!==undefined?Number(b.dataset.noise):Number(snapshot.limit)+Number(b.dataset.offset));return;}const node=selectedNode,epoch=viewEpoch;queuedNoise=null;clearTimeout(noiseTimer);noiseTimer=null;busy=true;document.querySelectorAll('[data-action]').forEach(x=>x.disabled=true);try{
if(pendingNoiseRequest)await pendingNoiseRequest.catch(()=>{});
const request={node,action:b.dataset.action};
if(request.action==='set_noise'){
 const n=b.dataset.noise!==undefined?Number(b.dataset.noise):b.dataset.offset!==undefined?Number(snapshot.limit)+Number(b.dataset.offset):$('noiseNumber').valueAsNumber;
 if(!Number.isFinite(n)||n<30||n>110)throw Error('Hãy nhập mức từ 30 đến 110 dB*');
 request.noise=n;selectNoise(n);
}
const r=await fetch('/api/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request)});const c=await r.json();if(!r.ok)throw Error(c.error);if(node===selectedNode&&epoch===viewEpoch)$('commandResult').textContent=`Đã gửi ${c.action}${c.noise!==undefined?' '+c.noise+' dB*':''} (${c.id.slice(0,8)}), theo dõi ACK trong bảng lệnh.`;
}catch(e){if(node===selectedNode&&epoch===viewEpoch)$('commandResult').textContent=e.message;}finally{busy=false;if(queuedNoise!==null&&!noiseTimer)noiseTimer=setTimeout(sendQueuedNoise,120);await refresh();}}));
window.addEventListener('resize',draw);render(emptyState());refresh();setInterval(refresh,1000);
})();
