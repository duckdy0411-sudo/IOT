// Real broker reconnect regression in a private test namespace; no user devices.
const mqtt=require('mqtt'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {monitorSubscriptions}=require('../middleware/mqtt-subscriptions.cjs');
const prefix='noisewatch-reconnect-'+Date.now(),topics=[prefix+'/data',prefix+'/ack'],states=[],received=[];
const client=mqtt.connect('mqtt://broker.hivemq.com:1883',{clientId:prefix,reconnectPeriod:500,connectTimeout:10000,resubscribe:false,queueQoSZero:false});
const report={at:new Date().toISOString(),source:'MQTT.js reconnect against public broker with isolated test topics',results:[]};
client.on('error',()=>{});client.on('message',(_topic,payload)=>received.push(payload.toString()));
const monitor=monitorSubscriptions(client,topics,s=>states.push(s));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){const end=Date.now()+30000;while(Date.now()<end){if(fn())return;await sleep(100);}throw Error('MQTT reconnect timeout');}
(async()=>{try{
 for(let cycle=0;cycle<3;cycle++){
  if(cycle){client.stream.destroy();await until(()=>states.at(-1)?.broker===false);}
  await until(()=>states.at(-1)?.subscribed);
  const payload='cycle-'+cycle;client.publish(topics[0],payload);await until(()=>received.includes(payload));
  report.results.push({name:'Receive after connection '+cycle,status:'PASS'});console.log('PASS',payload);
 }
 assert(states.filter(s=>s.subscribed).length>=3);report.status='PASS';
}catch(error){report.status='FAIL';report.error=error.message;process.exitCode=1;console.error(error.message);}
finally{monitor.stop();await new Promise(resolve=>client.end(true,resolve));const file=path.join(__dirname,'../data/verification/mqtt-reconnect.json');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(report,null,2));}
})();
