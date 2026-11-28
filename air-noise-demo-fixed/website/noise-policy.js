(function(root){
'use strict';
// Official Gazette, Circular 01/2025/TT-BNNMT, QCVN 26:2025/BNNMT.
// Table 1 values are BASE references. Table 2 duration adjustments are not applied.
const sourceUrl='https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2025/5/44899/56350-1-2025713-71401-2025-tt-bnnmt.pdf';
const profiles={
 road_abc:{table:5,zone:'A/B/C',source:'Giao thông đường bộ tác động khu vực A/B/C',values:[68,68,58],basis:'Bảng 5, mục 2.4'},
 machinery_b:{table:1,zone:'B',source:'Máy móc/thiết bị thuộc mục 1.3.3.1 tác động khu dân cư',values:[55,50,45],basis:'Mốc cơ sở Bảng 1, khu vực B'},
 machinery_a:{table:1,zone:'A',source:'Máy móc/thiết bị thuộc mục 1.3.3.1 tác động trường học/bệnh viện',values:[50,45,40],basis:'Mốc cơ sở Bảng 1, khu vực A'},
};
const stations=[
 {id:'N01',name:'Khu vực tuyến đường',profile:'road_abc'},
 {id:'N02',name:'Khu vực dân cư',profile:'machinery_b'},
 {id:'N03',name:'Khu vực trường học',profile:'machinery_a'},
 {id:'N04',name:'Khu vực bệnh viện',profile:'machinery_a'},
];
function profileFor(node){const station=stations.find(s=>s.id===node);if(!station)throw Error('ID trạm không hợp lệ');return profiles[station.profile];}
function hourAt(ms){return Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',hourCycle:'h23'}).format(new Date(ms)));}
function referenceAt(ms,node='N01'){
 const p=profileFor(node),h=hourAt(ms),band=h>=6&&h<18?0:h>=18&&h<22?1:2;
 return {standard:'QCVN 26:2025/BNNMT',profile:stations.find(s=>s.id===node).profile,table:p.table,zone:p.zone,source:p.source,basis:p.basis,limit:p.values[band],schedule:p.values.slice(),period:p.table===5?(band===2?'22:00–06:00':'06:00–22:00'):['06:00–18:00','18:00–22:00','22:00–06:00'][band],sourceUrl,unit:'dBA',baseOnly:p.table===1};
}
function limitAt(ms,node='N01'){return referenceAt(ms,node).limit;}
function quietAt(ms,node='N01'){return Math.max(30,Math.min(40,limitAt(ms,node)-10));}
function renderReference(id,node){
 const doc=typeof document==='undefined'?root.document:document,container=doc.getElementById(id);if(!container)return;
 const r=referenceAt(Date.now(),node);
 const key=node+':'+r.limit+':'+r.period;if(container._referenceKey===key)return;container._referenceKey=key;
 container.replaceChildren();const add=(tag,text)=>{const e=doc.createElement(tag);e.textContent=text;container.append(e);return e;};
 add('h2','Ngưỡng tham chiếu Việt Nam theo trạm');
 add('p',node+': '+r.basis+' · '+r.source+' · '+r.period+' · hiện tại '+r.limit+' dBA tham chiếu.');
 const scroll=add('div','');scroll.className='scroll';const table=doc.createElement('table');scroll.append(table);
 const body=doc.createElement('tbody');table.append(body);
 for(const values of [['Trạm / khu vực','Nguồn ồn mô phỏng','06–18h','18–22h','22–06h'],...stations.map(s=>{const p=profiles[s.profile];return [s.id+' · '+s.name,p.table===5?'Giao thông, Bảng 5':'Máy móc, Bảng 1, vùng '+p.zone,...p.values.map(String)];})]){
  const tr=doc.createElement('tr');body.append(tr);for(const value of values){const td=doc.createElement('td');td.textContent=value;tr.append(td);}
 }
 add('p','Đơn vị bảng: dBA. Wokwi dùng dB* mô phỏng theo các mốc này. N02–N04 dùng mốc cơ sở Bảng 1 cho nguồn thuộc mục 1.3.3.1, chưa cộng hiệu chỉnh thời gian ở Bảng 2. Cảnh báo demo không phải kết luận vi phạm; quy tắc giữ 15 giây là lựa chọn của đồ án. Mic laptop dùng dBFS riêng.');
 const a=add('a','Nguồn chính thức: QCVN 26:2025/BNNMT, Thông tư 01/2025/TT-BNNMT');a.href=sourceUrl;a.target='_blank';a.rel='noopener';
}
const api={stations,profiles,profileFor,referenceAt,limitAt,quietAt,renderReference,sourceUrl};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NoiseWatchPolicy=api;
})(typeof window==='undefined'?globalThis:window);
