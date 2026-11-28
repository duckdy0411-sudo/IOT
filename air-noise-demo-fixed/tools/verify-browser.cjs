// Real Chrome rendering with isolated data and explicit UI fixtures. Sends no device commands or Telegram messages.
// Requires playwright-core (or PLAYWRIGHT_MODULE pointing to its installed entry point) and Chrome.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const {limitAt,classify}=require('../middleware/engine.cjs');
const root=path.resolve(__dirname,'..'),directory=fs.mkdtempSync(path.join(os.tmpdir(),'noisewatch-ui-'));
const output=path.join(root,'output/browser-review'),evidence=path.join(root,'data/verification/browser-review.json');
const base='http://127.0.0.1:18086',group='noisewatch-ui-'+Date.now();
const report={at:new Date().toISOString(),source:'Headless Chrome, isolated middleware and browser UI fixtures; no Wokwi, physical sensor, phone or audible buzzer validation',results:[]};
let server,browser,page;
function pass(name){report.results.push({name,status:'PASS'});console.log('PASS',name);}
async function fits(label){
 const size=await page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth}));
 assert(size.document<=size.viewport+1,`${label}: horizontal overflow ${JSON.stringify(size)}`);
 pass(label+' has no page-level horizontal overflow');
}
async function checkPicker(label){
 for(const node of ['N01','N02','N03','N04']){
  await page.locator('#stationSelect').selectOption(node);
  const names=['Khu vực tuyến đường','Khu vực dân cư','Khu vực trường học','Khu vực bệnh viện'];
  assert.equal(await page.locator('#stationSelect option:checked').innerText(),node+' · '+names[Number(node.slice(1))-1]);
  await page.waitForFunction(node=>document.getElementById('stationName').textContent.startsWith(node),node);
  assert.equal(new URL(page.url()).searchParams.get('node'),node);
  if(new URL(page.url()).pathname!=='/mic'){const ref=await page.locator('#referenceDetails').innerText();assert(ref.includes('QCVN 26:2025/BNNMT'));assert(ref.includes(node));}
  assert.equal(await page.locator(`button[data-node="${node}"]`).getAttribute('aria-pressed'),'true');
 }
 pass(label+': dropdown selects N01–N04 and updates URL and active card');
}
(async()=>{try{
 fs.mkdirSync(output,{recursive:true});
 const now=Date.now(),limit=limitAt(now,'N03'),incidentId='ui-fixture-N03';
 const state={};for(const [i,node]of ['N01','N02','N03','N04'].entries()){
  const nodeLimit=limitAt(now,node);const noise=[40,nodeLimit-3,nodeLimit+7,30][i];const latest={node,at:now,noise,limit:nodeLimit,level:classify(noise,nodeLimit),simulated:true,muted:false,deviceSource:'software-device',inputSource:'web'};
  state[node]={latest,series:Array.from({length:30},(_,n)=>({...latest,at:now-(29-n)*2000})),incident:null};
 }
 fs.writeFileSync(path.join(directory,'state.json'),JSON.stringify(state));
 fs.writeFileSync(path.join(directory,'incidents.jsonl'),[
  {id:incidentId,node:'N03',type:'incident_open',at:now-45000,startedAt:now-60000,limit,peak:limit+12},
  {id:'ui-recovery',incidentId,node:'N03',type:'incident_recovered',at:now-5000,recoveredAt:now-20000,limit,peak:limit+12,durationMs:40000}
 ].map(e=>JSON.stringify(e)).join('\n')+'\n');
 // Exercise startup recovery in the full server too.
 fs.writeFileSync(path.join(directory,'telegram-outbox.json'),'{broken-ui-outbox');
 server=spawn(process.execPath,['middleware/server.cjs'],{cwd:root,env:{...process.env,PORT:'18086',DATA_DIR:directory,MQTT_GROUP:group,TELEGRAM_BOT_TOKEN:'',TELEGRAM_CHAT_ID:''},windowsHide:true,stdio:'ignore'});
 server.on('error',e=>{report.serverError=e.message;});
 let ready=false;for(let i=0;i<80;i++){
  try{const s=await(await fetch(base+'/api/state')).json();if(s.group===group){assert.equal(s.telegram.enabled,false);ready=true;break;}}catch{}
  await new Promise(r=>setTimeout(r,100));
 }
 assert(ready,'Isolated server did not start on port 18086');pass('Server starts with corrupt outbox and Telegram disabled');
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});report.browser=browser.version();
 const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
 page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto(base+'/real?node=N03');assert.equal(new URL(page.url()).pathname,'/demo');assert.equal(new URL(page.url()).searchParams.get('node'),'N03');
 for(const route of ['/demo','/mic','/']){await page.goto(base+route);assert.equal(await page.locator('nav a[href^="/real"]').count(),0);}
 pass('Three demo modes omit the hardware menu; old sensor URLs redirect to demo and keep the station');
 await page.clock.install();await page.goto(base+'/demo');
 await checkPicker('Demo mode');
 await page.locator('#stations button').filter({hasText:'N03'}).click();await page.locator('#red').click();
 await page.waitForFunction(()=>document.getElementById('level').textContent.startsWith('Đỏ'));
 await page.clock.fastForward(16000);
 assert.match(await page.locator('#incidentStatus').innerText(),/Đang có sự cố/);
 await page.locator('#stations button').filter({hasText:'N01'}).click();assert.equal(await page.locator('#noise').innerText(),'40.0');
 await page.locator('#stations button').filter({hasText:'N03'}).click();await page.locator('#quiet').click();await page.clock.fastForward(16000);
 assert.match(await page.locator('#incidents').innerText(),/Đã phục hồi/);pass('Demo opens/recovers incident and keeps station readings independent in Chrome');
 const downloadPromise=page.waitForEvent('download');await page.locator('#export').click();const download=await downloadPromise;
 const csvFile=path.join(output,'demo-N03.csv');await download.saveAs(csvFile);const csv=fs.readFileSync(csvFile,'utf8');assert(csv.includes('browser-demo,N03,'));
 pass('Demo CSV downloads with correct mode and selected station');
 await fits('Demo mobile 320px');await page.setViewportSize({width:390,height:844});await fits('Demo mobile 390px');await page.screenshot({path:path.join(output,'demo-mobile.png'),fullPage:true});
 await page.setViewportSize({width:1440,height:1000});await fits('Demo desktop');await page.screenshot({path:path.join(output,'demo-desktop.png'),fullPage:true});await page.clock.resume();
 await page.clock.setSystemTime(new Date());await page.goto(base+'/');await page.waitForFunction(()=>document.getElementById('device').textContent.includes('mất tín hiệu'));
 assert(await page.locator('[data-action="mute"]').isDisabled());pass('Wokwi view keeps restored readings offline until fresh telemetry');
 assert.match(await page.locator('#level').innerText(),/MẪU CŨ/);assert.equal(await page.locator('#telemetryRows tr').count(),20);assert.match(await page.locator('#mqttTopics').innerText(),/\/N01\/data/);pass('MQTT topics, received-sample table and explicit stale labels are visible');
 await checkPicker('Wokwi mode without online devices');
 const card=await page.locator('button[data-node="N01"]').elementHandle();await page.clock.fastForward(1500);assert(await card.evaluate(el=>el.isConnected));pass('Polling preserves station buttons instead of replacing focused elements');
 await page.route('**/api/state?*',route=>route.abort());await page.goto(base+'/?node=N04');
 await page.waitForFunction(()=>document.getElementById('connection').textContent.includes('Không kết nối'));
 await checkPicker('Middleware unavailable');assert(await page.locator('[data-action="mute"]').isDisabled());
 await page.unroute('**/api/state?*');await page.goto(base+'/');
 let status='pending';const posts=[];
 await page.route('**/api/state?*',async route=>{
  const response=await route.fetch(),s=await response.json();
  s.broker=true;s.subscribed=true;s.online=true;s.latest.at=Date.now();
  for(const station of s.stations){station.online=true;station.latest.at=Date.now();}
  s.commands=[{id:'ui-fixture-command',node:s.node,action:'mute',status,issuedAt:Date.now(),automatic:false}];
  await route.fulfill({json:s});
 });
 await page.route('**/api/command',async route=>{
  const d=route.request().postDataJSON();posts.push(d);await route.fulfill({status:202,json:{...d,id:'ui-fixture-command'}});
 });
 await page.waitForFunction(()=>document.getElementById('commands').textContent.includes('Chờ ACK'));
 await page.locator('#fleet button').filter({hasText:'N03'}).click();
 await page.waitForFunction(()=>document.getElementById('stationName').textContent.startsWith('N03'));
 await page.locator('[data-action="mute"]').click();assert.equal(posts.at(-1).node,'N03');assert.equal(posts.at(-1).action,'mute');
 status='applied';await page.waitForFunction(()=>document.getElementById('commands').textContent.includes('ESP32 đã thực thi'));
 status='timeout';await page.waitForFunction(()=>document.getElementById('commands').textContent.includes('Không có ACK'));
 pass('UI fixtures: commands target N03; pending, applied and timeout render separately');
 await fits('Wokwi desktop');await page.screenshot({path:path.join(output,'wokwi-desktop.png'),fullPage:true});
 for(const width of [390,320]){await page.setViewportSize({width,height:844});await fits(`Wokwi mobile ${width}px`);if(width===390)await page.screenshot({path:path.join(output,'wokwi-mobile.png'),fullPage:true});}
 const csvResponse=await context.request.get(base+'/api/export.csv?node=N03');assert.equal(csvResponse.status(),200);assert((await csvResponse.text()).includes('simulated,input_source,node'));
 const incidentCsv=await context.request.get(base+'/api/incidents.csv?node=N03');assert((await incidentCsv.text()).includes(incidentId));pass('CSV endpoints return source metadata and correct incident');
 const eventCsv=await context.request.get(base+'/api/events.csv?node=N03');assert.equal(eventCsv.status(),200);assert((await eventCsv.text()).includes('time_utc,node,event'));pass('Full persisted event CSV is downloadable by station');
 // Follow the actual link from the UI; print the same HTML through Chrome's PDF engine.
 const popupPromise=page.waitForEvent('popup');await page.locator('#incidentRows a').click();const printPage=await popupPromise;await printPage.waitForLoadState();
 assert.match(await printPage.locator('body').innerText(),/N03 · Khu vực trường học/);
 let printCalls=0;await printPage.exposeFunction('recordPrintCall',()=>{printCalls++;});await printPage.evaluate(()=>{window.print=()=>window.recordPrintCall();});
 await printPage.getByRole('button',{name:'In / Lưu PDF'}).click();assert.equal(printCalls,1);
 await printPage.emulateMedia({media:'print'});assert(await printPage.getByRole('button',{name:'In / Lưu PDF'}).isHidden());
 await printPage.pdf({path:path.join(output,'incident-N03.pdf'),format:'A4',printBackground:true,margin:{top:'12mm',right:'12mm',bottom:'12mm',left:'12mm'}});
 assert.equal((await context.request.get(base+'/api/incident-report?node=N01&id='+incidentId)).status(),404);
 pass('Incident link, print action, print CSS and browser PDF export work; wrong station returns 404');
 assert.deepEqual(errors,[]);pass('No browser JavaScript errors');report.status='PASS';
}catch(e){report.status='FAIL';report.error=e.stack;console.error(e.message);process.exitCode=1;if(page)await page.screenshot({path:path.join(output,'failure.png'),fullPage:true}).catch(()=>{});}
finally{
 if(browser)await browser.close();
 if(server&&server.exitCode===null)await new Promise(resolve=>{server.once('exit',resolve);server.kill();});
 fs.mkdirSync(path.dirname(evidence),{recursive:true});fs.writeFileSync(evidence,JSON.stringify(report,null,2));
 console.log('Evidence:',evidence);console.log('Isolated data retained:',directory);
}})();
