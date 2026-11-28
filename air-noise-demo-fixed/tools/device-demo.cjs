// Software stand-in for protocol checks, not Wokwi/ESP32 firmware.
const mqtt=require('mqtt');const node=process.env.NODE_ID||'N01';
if(!/^N0[1-4]$/.test(node))throw Error('NODE_ID must be N01-N04');
const base=`iot/${process.env.MQTT_GROUP||'nhom-iot-demo-7381'}/airnoise/${node}`;
const client=mqtt.connect(process.env.MQTT_URL||'mqtt://broker.hivemq.com:1883',{clientId:`software-device-${process.pid}`});
let level=0,mutedUntil=0,webNoise=null;const started=Date.now(),seen=new Map();
function send(){const elapsed=(Date.now()-started)/1000,noise=webNoise??(elapsed<10?45:elapsed<35?75:45);client.publish(`${base}/data`,JSON.stringify({node,noise,simulated:true,muted:Date.now()<mutedUntil,appliedLevel:level,inputSource:webNoise===null?'potentiometer':'web',controlSource:'software-device',timestamp:Date.now()-started}));}
client.on('connect',()=>{client.subscribe(`${base}/command`);console.log(`SOFTWARE device ${node} (not ESP32; do not run alongside Wokwi with the same ID)`);});client.on('error',e=>console.error(e.message));
client.on('message',(topic,payload)=>{try{
 const c=JSON.parse(payload);if(c.node&&c.node!==node)return;
 if(seen.has(c.id)){client.publish(`${base}/ack`,seen.get(c.id));return;}
 if(c.action==='set_alert')level=c.level;
 if(c.action==='mute')mutedUntil=Date.now()+60000;
 if(c.action==='unmute')mutedUntil=0;
 if(c.action==='set_noise')webNoise=c.noise;
 if(c.action==='use_sensor')webNoise=null;
 const ack=JSON.stringify({node,id:c.id,status:'applied',appliedLevel:level,muted:Date.now()<mutedUntil,softwareDevice:true});
 seen.set(c.id,ack);if(seen.size>100)seen.delete(seen.keys().next().value);client.publish(`${base}/ack`,ack);
 if(['set_noise','use_sensor'].includes(c.action))send();
}catch(e){console.error(e.message);}});
setInterval(send,2000);
process.on('SIGINT',()=>client.end());
