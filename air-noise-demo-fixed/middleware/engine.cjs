const {randomUUID}=require('node:crypto');
const {limitAt,referenceAt}=require('../website/noise-policy.js');
function classify(noise,limit){return noise>limit?2:noise>=limit-5?1:0;}
class Engine {
  constructor({publish,record,node='N01',clock=Date.now,holdMs=15000,timeoutMs=30000}){
    Object.assign(this,{publish,record,node,clock,holdMs,timeoutMs});
    this.latest=null;this.series=[];this.online=false;this.seen=false;this.overSince=null;this.clearSince=null;this.incident=null;this.pending=new Map();this.commands=[];this.lastLevel=null;this.lastLimit=null;
  }
  event(type,details={}){const e={id:randomUUID(),node:this.node,at:this.clock(),type,simulated:this.latest?.simulated!==false,...details};this.record(e);return e;}
  command(action,values={},automatic=false){
    if(!this.online) throw new Error('Trạm chưa có dữ liệu hoặc đã mất tín hiệu');
    this.tick();
    if(!this.online)throw new Error('Trạm đã mất tín hiệu');
    const c={id:randomUUID(),node:this.node,action,...values,issuedAt:this.clock(),status:'pending',automatic};
    this.pending.set(c.id,c);this.commands.unshift(c);this.commands=this.commands.slice(0,100);
    this.event('command_sent',{command:{...c}});
    try{this.publish(c);}catch(e){this.pending.delete(c.id);c.status='failed';this.event('command_failed',{command:{...c},reason:e.message});throw e;}
    return c;
  }
  sample(raw){
    if(raw.node!==this.node||typeof raw.noise!=='number'||!Number.isFinite(raw.noise)||raw.noise<0||raw.noise>150)throw new Error('Bản tin trạm/noise không hợp lệ');
    const now=this.clock(),previous=this.latest;if(this.latest&&now-this.latest.at>this.timeoutMs)this.tick();
    if(previous&&Number.isFinite(raw.timestamp)&&Number.isFinite(previous.uptimeMs)&&raw.timestamp<previous.uptimeMs){
      this.event('device_restart',{previousUptimeMs:previous.uptimeMs,uptimeMs:raw.timestamp});
      this.overSince=null;this.clearSince=null;this.interruptIncident('device_restart');
    }
    if(!this.online)this.event(this.seen?'device_reconnected':'device_online');
    this.online=true;this.seen=true;
    const reference=referenceAt(now,this.node),limit=reference.limit,level=classify(raw.noise,limit);
    this.latest={node:this.node,at:now,noise:raw.noise,limit,level,simulated:raw.simulated!==false,uptimeMs:raw.timestamp,muted:raw.muted===true,deviceLevel:raw.appliedLevel,deviceLimit:raw.noiseLimit,timeSynced:raw.timeSynced===true,deviceSource:raw.controlSource||'unknown',inputSource:raw.simulated===false?'sensor':raw.inputSource==='web'?'web':'potentiometer'};
    this.latest.reference=reference;
    this.series.push(this.latest);this.series=this.series.slice(-180);
    this.record({id:randomUUID(),type:'sample',...this.latest});
    if(!previous||previous.level!==level||previous.limit!==limit)this.event('level_changed',{previousLevel:previous?.level??null,level,noise:raw.noise,limit});
    if(!previous||['deviceLevel','muted','deviceSource','inputSource'].some(key=>previous[key]!==this.latest[key]))this.event('device_output_changed',{noise:raw.noise,limit,level,deviceLevel:this.latest.deviceLevel??null,muted:this.latest.muted,deviceSource:this.latest.deviceSource,inputSource:this.latest.inputSource});
    if(level!==this.lastLevel||limit!==this.lastLimit||!this.commands.length||now-(this.lastControlAt||0)>=10000){
      try{this.command('set_alert',{level,limit},true);this.lastLevel=level;this.lastLimit=limit;this.lastControlAt=now;}
      catch{this.lastLevel=null;}
    }
    if(level===2){
      this.clearSince=null;if(this.overSince===null){this.overSince=now;this.overPeak=raw.noise;}
      this.overPeak=Math.max(this.overPeak,raw.noise);
      if(this.incident===null&&now-this.overSince>=this.holdMs)this.incident=this.event('incident_open',{noise:raw.noise,limit,reference,startedAt:this.overSince,peak:this.overPeak});
      if(this.incident)this.incident.peak=Math.max(this.incident.peak,raw.noise);
    }else{
      this.overSince=null;
      if(this.incident&&level===0){
        if(this.clearSince===null)this.clearSince=now;
        if(now-this.clearSince>=this.holdMs){this.event('incident_recovered',{incidentId:this.incident.id,noise:raw.noise,limit,peak:this.incident.peak,startedAt:this.incident.startedAt,recoveredAt:this.clearSince,interrupted:!!this.incident.interrupted,durationMs:this.incident.interrupted?null:this.clearSince-this.incident.startedAt});this.incident=null;this.clearSince=null;}
      }else this.clearSince=null;
    }
  }
  ack(a){
    const c=this.pending.get(a.id);if(!c||a.node!==this.node||!['applied','rejected'].includes(a.status))return;
    c.status=a.status;c.ackAt=this.clock();c.device=a;this.pending.delete(a.id);this.event('command_ack',{command:{...c}});
    if(a.status==='rejected'&&c.action==='set_alert')this.lastLevel=null;
  }
  tick(){
    const now=this.clock();
    if(this.online&&now-this.latest.at>this.timeoutMs){this.online=false;this.overSince=null;this.clearSince=null;this.lastLevel=null;this.event('device_offline');this.interruptIncident('device_offline');}
    for(const [id,c] of this.pending)if(now-c.issuedAt>=10000){c.status='timeout';this.pending.delete(id);this.event('command_timeout',{command:{...c}});if(c.action==='set_alert')this.lastLevel=null;}
  }
  interruptIncident(reason){
    if(!this.incident||this.incident.interrupted)return;
    this.incident.interrupted=true;
    this.event('incident_interrupted',{incidentId:this.incident.id,reason,peak:this.incident.peak});
  }
  restore(value){
    if(value?.latest?.node!==this.node)return;
    this.latest=value.latest;this.series=Array.isArray(value.series)?value.series.slice(-180):[];
    this.incident=value.incident||null;this.seen=true;this.online=false;
    this.overSince=null;this.clearSince=null;this.interruptIncident('middleware_restart');
  }
  snapshot(){return {node:this.node,online:this.online,latest:this.latest,series:this.series,incident:this.incident,commands:this.commands,limit:limitAt(this.clock(),this.node),reference:referenceAt(this.clock(),this.node),rules:{holdMs:this.holdMs,timeoutMs:this.timeoutMs}};}
}
module.exports={Engine,limitAt,classify};
