const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),mqtt=require('mqtt');
const {Fleet}=require('./fleet.cjs');
const {monitorSubscriptions}=require('./mqtt-subscriptions.cjs');
const {commandRequest}=require('./commands.cjs');
const {IncidentStore}=require('./incident-store.cjs');
const {Telegram}=require('./telegram.cjs');
const {incidentReport}=require('./incident-report.cjs');
const {RealRuntime}=require('./real-runtime.cjs');
const root=path.resolve(__dirname,'..');if(fs.existsSync(path.join(root,'.env')))process.loadEnvFile(path.join(root,'.env'));
const dataDir=process.env.DATA_DIR||path.join(root,'data');fs.mkdirSync(dataDir,{recursive:true});
const telegram=new Telegram({file:path.join(dataDir,'telegram-outbox.json'),token:process.env.TELEGRAM_BOT_TOKEN,chatId:process.env.TELEGRAM_CHAT_ID});
const group=process.env.MQTT_GROUP||'nhom-iot-demo-7381',base=`iot/${group}/airnoise`;
const client=mqtt.connect(process.env.MQTT_URL||'mqtt://broker.hivemq.com:1883',{clientId:`noisewatch-middleware-${process.pid}`,reconnectPeriod:3000,connectTimeout:10000,queueQoSZero:false,resubscribe:false});
let broker=false,subscribed=false,brokerError='';const events=[];
const mqttStats={startedAt:Date.now(),connectedAt:null,rejected:0,lastError:null,nodes:Object.fromEntries(['N01','N02','N03','N04'].map(node=>[node,{dataCount:0,ackCount:0,lastDataAt:null,lastAckAt:null}]))};
function mqttSnapshot(node){const url=new URL(process.env.MQTT_URL||'mqtt://broker.hivemq.com:1883');return {startedAt:mqttStats.startedAt,connectedAt:mqttStats.connectedAt,host:url.hostname,port:url.port||'1883',...mqttStats.nodes[node],rejected:mqttStats.rejected,lastError:mqttStats.lastError,topics:{data:`${base}/${node}/data`,command:`${base}/${node}/command`,ack:`${base}/${node}/ack`}};}
// JSONL is append-only and survives closing the browser or restarting middleware.
const eventFile=path.join(dataDir,'events.jsonl'),sampleFile=path.join(dataDir,'samples.jsonl');
const incidents=new IncidentStore(path.join(dataDir,'incidents.jsonl'),eventFile);
if(fs.existsSync(eventFile)){const lines=fs.readFileSync(eventFile,'utf8').trim().split('\n').slice(-300);for(const line of lines)try{events.push(JSON.parse(line));}catch{}}
function record(e){fs.appendFileSync(e.type==='sample'?sampleFile:eventFile,JSON.stringify(e)+'\n');incidents.record(e);telegram.record(e);if(e.type!=='sample'){events.unshift(e);events.splice(300);}}
events.sort((a,b)=>b.at-a.at);
const fleet=new Fleet({record,publish(node,c){if(!broker||!subscribed)throw new Error('MQTT chưa sẵn sàng');client.publish(`${base}/${node}/command`,JSON.stringify(c),{qos:0,retain:false},err=>{if(err)console.error('Publish:',err.message);});}});
const realBase=`iot/${group}/airnoise-real`;
const real=new RealRuntime({directory:path.join(dataDir,'real'),notify:e=>telegram.record(e),publish(node,c){if(!broker||!subscribed)throw Error('MQTT chưa sẵn sàng');client.publish(`${realBase}/${node}/command`,JSON.stringify(c),{qos:0,retain:false});}});
const stateFile=path.join(dataDir,'state.json');
if(fs.existsSync(stateFile))try{
 const saved=JSON.parse(fs.readFileSync(stateFile,'utf8'));
 for(const [node,value] of Object.entries(saved)){
  if(value.incident&&incidents.items.get(value.incident.id)?.status==='recovered')value.incident=null;
  fleet.get(node).restore(value);
 }
}catch(e){console.warn('Không khôi phục được trạng thái:',e.message);}
function saveState(){
 const saved={};for(const [node,e]of fleet.engines)saved[node]={latest:e.latest,series:e.series,incident:e.incident};
 fs.writeFileSync(stateFile+'.tmp',JSON.stringify(saved));fs.renameSync(stateFile+'.tmp',stateFile);
}
monitorSubscriptions(client,[`${base}/+/data`,`${base}/+/ack`,`${realBase}/+/data`,`${realBase}/+/ack`],state=>{broker=state.broker;subscribed=state.subscribed;brokerError=state.error;if(broker)mqttStats.connectedAt=Date.now();});
client.on('error',e=>{brokerError=e.message;console.error('MQTT:',e.message);});
client.on('message',(topic,payload,packet)=>{if(packet.retain||payload.length>4096)return;try{const d=JSON.parse(payload);const parts=topic.split('/');if(parts[2]==='airnoise-real')real.receive(parts[3],parts[4],d);else{fleet.receive(parts[3],parts[4],d);const stats=mqttStats.nodes[parts[3]];if(stats){const data=parts[4]==='data';stats[data?'dataCount':'ackCount']++;stats[data?'lastDataAt':'lastAckAt']=Date.now();}if(parts[4]==='data')saveState();}}catch(e){mqttStats.rejected++;mqttStats.lastError=String(e.message).slice(0,160);console.warn('Bỏ bản tin:',e.message);}});
setInterval(()=>fleet.tick(),500).unref();
setInterval(()=>real.fleet.tick(),500).unref();
setInterval(()=>telegram.tick().catch(()=>console.error('Không lưu được trạng thái Telegram')),1000).unref();
function json(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));}
const allowed={'/noise-policy.js':'noise-policy.js','/':'station.html','/demo':'experience.html','/mic':'mic.html','/mic.js':'mic.js','/mic-core.js':'mic-core.js','/mic.css':'mic.css','/station-picker.js':'station-picker.js','/experience.js':'experience.js','/experience.css':'experience.css','/station.js':'station.js','/station.css':'station.css','/4-stations.html':'4-stations.html','/app.js':'app.js'};
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&url.pathname==='/real'){res.writeHead(302,{Location:'/demo'+url.search});res.end();return;}
 const node=url.searchParams.get('node')||'N01';
 if(url.searchParams.has('node'))try{fleet.get(node);}catch(e){return json(res,400,{error:e.message});}
 if(req.method==='GET'&&url.pathname==='/api/real/state')return json(res,200,{...real.snapshot(node),telegram:telegram.snapshot(node,false),broker,subscribed,group,topic:realBase});
 if(req.method==='POST'&&url.pathname==='/api/real/command'){
  if(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`)return json(res,403,{error:'Origin không hợp lệ'});
  try{let body='';for await(const chunk of req){body+=chunk;if(body.length>2048)throw Error('Yêu cầu quá lớn');}const d=JSON.parse(body);return json(res,202,real.command(d.node||'N01',d.action));}catch(e){return json(res,400,{error:e.message});}
 }
 if(req.method==='GET'&&url.pathname==='/api/state'){
  try{const e=fleet.get(node),history=incidents.list(node,e.incident);return json(res,200,{...e.snapshot(),telegram:telegram.snapshot(node,true),mqtt:mqttSnapshot(node),incidents:history.slice(0,100),incidentTotal:history.length,stations:fleet.summary(),broker,subscribed,brokerError,group,events:events.filter(e=>(e.node||'N01')===node)});}catch(e){return json(res,400,{error:e.message});}
 }
 if(req.method==='GET'&&url.pathname==='/api/incidents.csv'){
  const rows=url.searchParams.has('node')?incidents.list(node,fleet.get(node).incident):[...fleet.engines].flatMap(([id,e])=>incidents.list(id,e.incident));
  const iso=ms=>Number.isFinite(ms)?new Date(ms).toISOString():'';
  const csv=[['id','node','started_utc','opened_utc','recovered_utc','closed_utc','peak_simulated_db','reference_limit','status','duration_ms','data_gap'],...rows.map(x=>[x.id,x.node,iso(x.startedAt),iso(x.openedAt),iso(x.recoveredAt),iso(x.closedAt),x.peak,x.limit,x.status,x.interrupted?'':x.durationMs,x.interrupted?'yes':'no'])].map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
  res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="noisewatch-incidents.csv"'});res.end('\ufeff'+csv);return;
 }
 if(req.method==='GET'&&url.pathname==='/api/incident-report'){
  const engine=fleet.get(node),item=incidents.list(node,engine.incident).find(x=>x.id===url.searchParams.get('id'));
  if(!item)return json(res,404,{error:'Không tìm thấy sự cố của trạm này'});
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(incidentReport(item,fleet.summary().find(x=>x.id===node).name));return;
 }
 if(req.method==='GET'&&url.pathname==='/api/events.csv'){
  res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="noisewatch-events.csv"'});
  const cell=v=>'"'+String(v??'').replaceAll('"','""')+'"';
  res.write('\ufefftime_utc,node,event,noise,limit,level,device_level,muted,input_source,command_id,details\r\n');
  if(fs.existsSync(eventFile))for await(const line of require('node:readline').createInterface({input:fs.createReadStream(eventFile),crlfDelay:Infinity})){
   let e;try{e=JSON.parse(line);}catch{continue;}
   if(url.searchParams.has('node')&&(e.node||'N01')!==node)continue;
   res.write([Number.isFinite(e.at)?new Date(e.at).toISOString():'',e.node||'N01',e.type,e.noise,e.limit,e.level,e.deviceLevel,e.muted,e.inputSource,e.command?.id,JSON.stringify(e)].map(cell).join(',')+'\r\n');
  }res.end();return;
 }
 if(req.method==='GET'&&url.pathname==='/api/export'){
   res.writeHead(200,{'Content-Type':'application/x-ndjson; charset=utf-8','Content-Disposition':'attachment; filename="noisewatch-samples.jsonl"'});
   if(fs.existsSync(sampleFile))fs.createReadStream(sampleFile).pipe(res);else res.end();return;
 }
 if(req.method==='GET'&&url.pathname==='/api/export.csv'){
   res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="noisewatch-samples.csv"'});
   res.write('\ufefftime_utc,noise_simulated_db,reference_limit,alert_level,muted,control_source,device_level,device_limit,uptime_ms,time_synced,reference_profile,reference_table,reference_period,simulated,input_source,node\r\n');
   if(fs.existsSync(sampleFile)){
     const readline=require('node:readline');
     for await(const line of readline.createInterface({input:fs.createReadStream(sampleFile),crlfDelay:Infinity})){
       try{const r=JSON.parse(line);if(url.searchParams.has('node')&&(r.node||'N01')!==node)continue;res.write([new Date(r.at).toISOString(),r.noise,r.limit,r.level,r.muted,JSON.stringify(r.deviceSource),r.deviceLevel??'',r.deviceLimit??'',r.uptimeMs??'',r.timeSynced??'',r.reference?.profile??'',r.reference?.table??'',r.reference?.period??'',r.simulated!==false,r.inputSource||'unknown',r.node||'N01'].join(',')+'\r\n');}catch{}
     }
   }res.end();return;
 }
 if(req.method==='POST'&&url.pathname==='/api/command'){
   if(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`)return json(res,403,{error:'Origin không hợp lệ'});
   try{let body='';for await(const chunk of req){body+=chunk;if(body.length>2048)throw new Error('Yêu cầu quá lớn');}const d=JSON.parse(body);
     const engine=fleet.get(d.node||'N01');
     const {action,values}=commandRequest(d,engine.latest);
     return json(res,202,engine.command(action,values));
   }catch(e){return json(res,400,{error:e.message});}
 }
 if(req.method==='GET'&&allowed[url.pathname]){const file=allowed[url.pathname],target=path.join(root,'website',file);if(!fs.existsSync(target))return json(res,404,{error:'Không tìm thấy'});res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-cache'});const stream=fs.createReadStream(target);stream.on('error',()=>res.destroy());return stream.pipe(res);}
 json(res,404,{error:'Không tìm thấy'});
});
server.listen(Number(process.env.PORT||8000),'127.0.0.1',()=>console.log(`NoiseWatch http://localhost:${process.env.PORT||8000} — ${base}`));
function close(){client.end(true);server.close(()=>process.exit(0));}process.on('SIGINT',close);process.on('SIGTERM',close);
