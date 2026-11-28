const fs=require('fs'),path=require('path'),http=require('http');
const root=path.resolve(__dirname,'..');
if(fs.existsSync(path.join(root,'.env')))process.loadEnvFile(path.join(root,'.env'));
const url=new URL(process.env.MQTT_URL||'mqtt://broker.hivemq.com:1883');
process.env.MQTT_HOST=url.hostname;process.env.MQTT_PORT=url.port||'1883';
process.env.NOISEWATCH_TOPIC=`iot/${process.env.MQTT_GROUP||'nhom-iot-demo-7381'}/+/+/+`;
const RED=require('node-red');const server=http.createServer();
RED.init(server,{userDir:path.join(root,'node-red'),nodesDir:path.join(root,'node-red/nodes'),flowFile:'flows.json',uiPort:Number(process.env.NODE_RED_PORT||1880),httpAdminRoot:'/',httpNodeRoot:'/flows',disableEditor:false});
// Run the next router only after the admin router yields. Two independent
// request listeners raced while static editor files were still streaming.
server.on('request',(req,res)=>RED.httpAdmin(req,res,()=>RED.httpNode(req,res,()=>{
 if(!res.headersSent){res.writeHead(404);res.end('Not found');}
})));
server.listen(Number(process.env.NODE_RED_PORT||1880),'127.0.0.1',()=>RED.start());
async function stop(){await RED.stop();server.close(()=>process.exit(0));}process.on('SIGINT',stop);process.on('SIGTERM',stop);
