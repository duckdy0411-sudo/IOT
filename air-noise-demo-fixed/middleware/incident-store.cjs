const fs=require('node:fs');
const types=new Set(['incident_open','incident_recovered','incident_interrupted']);
class IncidentStore{
 constructor(file,legacyFile){
  this.file=file;this.items=new Map();
  const existing=fs.existsSync(file);
  const source=existing?file:legacyFile;
  const raw=source&&fs.existsSync(source)?fs.readFileSync(source,'utf8'):'';
  for(const line of raw.split('\n')){
   try{const e=JSON.parse(line);if(types.has(e.type)){this.apply(e);if(!existing)fs.appendFileSync(this.file,JSON.stringify(e)+'\n');}}catch{}
  }
  if(existing&&raw&&!raw.endsWith('\n'))fs.appendFileSync(this.file,'\n');
 }
 apply(e){
  const id=e.type==='incident_open'?e.id:e.incidentId;
  if(!id)return;
  const previous=this.items.get(id)||{id,node:e.node||'N01',startedAt:e.startedAt,limit:e.limit};
  const item={...previous};
  if(e.type==='incident_open')Object.assign(item,{startedAt:e.startedAt,openedAt:e.at,limit:e.limit,reference:e.reference??null,peak:e.peak??e.noise,status:'open'});
  if(e.type==='incident_interrupted')Object.assign(item,{interrupted:true,interruptedAt:e.at,interruptionReason:e.reason,peak:e.peak??previous.peak});
  if(e.type==='incident_recovered')Object.assign(item,{status:'recovered',closedAt:e.at,recoveredAt:e.recoveredAt,peak:e.peak??previous.peak,interrupted:!!e.interrupted||!!previous.interrupted,durationMs:e.durationMs});
  if(item.interrupted)item.durationMs=null;
  this.items.set(id,item);
 }
 record(e){if(!types.has(e.type))return;this.apply(e);fs.appendFileSync(this.file,JSON.stringify(e)+'\n');}
 list(node,active){
  const items=new Map(this.items);
  if(active){const previous=items.get(active.id)||{};items.set(active.id,{...previous,id:active.id,node,startedAt:active.startedAt,openedAt:active.at,limit:active.limit,reference:active.reference??previous.reference??null,peak:active.peak,interrupted:!!active.interrupted||!!previous.interrupted,status:'open'});}
  return [...items.values()].filter(x=>!node||x.node===node).map(x=>x.status==='open'&&x.id!==active?.id?{...x,status:'unconfirmed'}:x).sort((a,b)=>(b.startedAt||0)-(a.startedAt||0));
 }
}
module.exports={IncidentStore};
