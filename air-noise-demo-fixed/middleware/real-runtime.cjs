const fs=require('node:fs'),path=require('node:path');
const {Fleet}=require('./fleet.cjs'),{IncidentStore}=require('./incident-store.cjs');
class RealRuntime{
 constructor({directory,publish,notify=()=>{}}){
  fs.mkdirSync(directory,{recursive:true});this.directory=directory;this.events=[];
  const eventFile=path.join(directory,'events.jsonl');
  if(fs.existsSync(eventFile)){
   const raw=fs.readFileSync(eventFile,'utf8');
   for(const line of raw.split('\n'))try{
    const e=JSON.parse(line);
    if(e&&/^N0[1-4]$/.test(e.node)&&typeof e.type==='string'&&e.type!=='sample'&&Number.isFinite(e.at))this.events.push(e);
   }catch{}
   // Later log entries win ties, matching unshift() during live operation.
   this.events.reverse().sort((a,b)=>b.at-a.at);this.events.splice(300);
   // A crash can leave an incomplete final line. Separate it from future writes.
   if(raw&&!raw.endsWith('\n'))fs.appendFileSync(eventFile,'\n');
  }
  this.incidents=new IncidentStore(path.join(directory,'incidents.jsonl'));
  this.fleet=new Fleet({publish,record:e=>{
   fs.appendFileSync(path.join(directory,e.type==='sample'?'samples.jsonl':'events.jsonl'),JSON.stringify(e)+'\n');
   this.incidents.record(e);notify(e);if(e.type!=='sample'){this.events.unshift(e);this.events.splice(300);}
  }});
  const file=path.join(directory,'state.json');if(fs.existsSync(file))try{for(const [node,value]of Object.entries(JSON.parse(fs.readFileSync(file,'utf8')))){if(value.incident&&this.incidents.items.get(value.incident.id)?.status==='recovered')value.incident=null;this.fleet.get(node).restore(value);}}catch{}
 }
 receive(node,kind,data){
  if(kind==='data'&&(data.simulated!==false||data.inputSource==='web'))throw Error('Kênh thực tế chỉ nhận simulated:false từ cảm biến');
  this.fleet.receive(node,kind,data);
  if(kind==='data'){const state=Object.fromEntries([...this.fleet.engines].map(([id,e])=>[id,{latest:e.latest,series:e.series,incident:e.incident}]));const file=path.join(this.directory,'state.json');fs.writeFileSync(file+'.tmp',JSON.stringify(state));fs.renameSync(file+'.tmp',file);}
 }
 snapshot(node){const e=this.fleet.get(node);return {...e.snapshot(),stations:this.fleet.summary(),incidents:this.incidents.list(node,e.incident),events:this.events.filter(x=>x.node===node),mode:'real'};}
 command(node,action){if(!['mute','unmute','sync_alert'].includes(action))throw Error('Chế độ thực tế không cho chỉnh số đo');const e=this.fleet.get(node);return action==='sync_alert'?e.command('set_alert',{level:e.latest?.level,limit:e.latest?.limit}):e.command(action,action==='mute'?{seconds:60}:{});}
}
module.exports={RealRuntime};
