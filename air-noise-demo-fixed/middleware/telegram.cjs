const fs=require('node:fs');
const {randomUUID}=require('node:crypto');
function validItem(item){
 return item&&typeof item==='object'&&['id','incidentId','node','text'].every(key=>typeof item[key]==='string'&&item[key].length>0)
  &&['queued','sent','failed'].includes(item.status)&&Number.isInteger(item.attempts)&&item.attempts>=0&&Number.isFinite(item.nextAt)&&Number.isFinite(item.at);
}
class Telegram {
 constructor({file,token='',chatId='',fetcher=fetch,clock=Date.now,warn=message=>console.warn(message)}){
  this.file=file;this.token=token;this.chatId=chatId;this.fetcher=fetcher;this.clock=clock;this.busy=false;this.items=[];
  if(fs.existsSync(file)){
   const raw=fs.readFileSync(file,'utf8');
   try{
    const items=JSON.parse(raw);
    if(!Array.isArray(items)||!items.every(validItem))throw new Error('Invalid outbox');
    this.items=items;
   }catch{
    // Preserve the original bytes for recovery; never print message text or credentials.
    fs.renameSync(file,`${file}.corrupt-${Date.now()}-${randomUUID()}`);
    warn('Telegram: file hàng đợi không hợp lệ đã được lưu riêng (.corrupt-*); khởi tạo hàng đợi trống. Cần kiểm tra bản sao để khôi phục tin cũ.');
   }
  }
 }
 get enabled(){return !!(this.token&&/^\d+$/.test(this.chatId));}
 save(){fs.writeFileSync(this.file+'.tmp',JSON.stringify(this.items));fs.renameSync(this.file+'.tmp',this.file);}
 record(e){
  if(!['incident_open','incident_recovered'].includes(e.type)||!this.enabled||this.items.some(x=>x.id===e.id))return;
  const recovery=e.type==='incident_recovered';
  const text=[recovery?'🟢 NOISEWATCH · ĐÃ VỀ XANH':'🔴 NOISEWATCH · CẢNH BÁO ĐỎ KÉO DÀI',`Trạm: ${e.node}`,`Mã sự cố: ${e.incidentId||e.id}`,`Thời gian: ${new Date(e.at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}`,`Đỉnh: ${e.peak} ${e.simulated===false?'dB (thiết bị)':'dB*'} · Mốc: ${e.limit} dB`,recovery?'Đã về xanh liên tục 15 giây.':'Vượt mốc liên tục ít nhất 15 giây. Hãy kiểm tra khu vực.',e.interrupted?'Có gián đoạn dữ liệu.':'',e.simulated===false?'Nguồn thiết bị thực tế; cần xác minh cảm biến và hiệu chuẩn.':'Dữ liệu mô phỏng, chưa hiệu chuẩn.'].filter(Boolean).join('\n');
  this.items.push({id:e.id,incidentId:e.incidentId||e.id,node:e.node,simulated:e.simulated!==false,text,status:'queued',attempts:0,nextAt:this.clock(),at:e.at});this.save();
 }
 snapshot(node,simulated){return {enabled:this.enabled,items:this.items.filter(x=>x.node===node&&(simulated===undefined||(x.simulated!==false)===simulated)).slice(-20).reverse().map(({text,...x})=>x)};}
 async tick(){
  if(!this.enabled||this.busy)return;
  const item=this.items.find((x,index)=>x.status==='queued'&&x.nextAt<=this.clock()&&!this.items.slice(0,index).some(previous=>previous.incidentId===x.incidentId&&previous.status==='queued'));if(!item)return;this.busy=true;
  try{
   item.attempts++;this.save();
   const response=await this.fetcher(`https://api.telegram.org/bot${this.token}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:this.chatId,text:item.text}),signal:AbortSignal.timeout(10000)});
   const body=await response.json();
   if(response.ok&&body.ok){item.status='sent';item.sentAt=this.clock();item.error=null;}
   else {item.error=`Telegram HTTP ${response.status}`;item.status=[400,401,403].includes(response.status)?'failed':'queued';item.nextAt=this.clock()+Math.max(5000,Math.min(3600000,Number(body.parameters?.retry_after||0)*1000),Math.min(300000,5000*2**Math.min(item.attempts-1,6)));}
  }catch{item.error='Không kết nối được Telegram hoặc phản hồi không hợp lệ';item.nextAt=this.clock()+Math.min(300000,5000*2**Math.min(item.attempts-1,6));}
  finally{this.busy=false;this.save();}
 }
}
module.exports={Telegram};
