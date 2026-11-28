const {Engine}=require('./engine.cjs');
const STATIONS=require('../website/noise-policy.js').stations;
class Fleet{
 constructor({publish,record,clock=Date.now}){
  this.engines=new Map(STATIONS.map(s=>[s.id,new Engine({node:s.id,publish:c=>publish(s.id,c),record,clock})]));
 }
 get(node='N01'){const e=this.engines.get(node);if(!e)throw new Error('ID trạm không hợp lệ');return e;}
 receive(node,kind,data){
  const e=this.get(node);if(data.node!==node)throw new Error('ID payload không khớp topic');
  if(kind==='data')e.sample(data);else if(kind==='ack')e.ack(data);else throw new Error('Topic không hợp lệ');
 }
 tick(){for(const e of this.engines.values())e.tick();}
 summary(){return STATIONS.map(s=>({...s,...this.get(s.id).snapshot(),series:undefined,commands:undefined}));}
}
module.exports={Fleet,STATIONS};
