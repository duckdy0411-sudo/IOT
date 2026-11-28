// Tests microphone capture in Chrome with a synthetic WAV input. Never accesses the laptop's physical microphone.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'noisewatch-mic-')),output=path.join(root,'output/mic-review');
const base='http://127.0.0.1:18087',group='noisewatch-mic-test-'+Date.now(),report={at:new Date().toISOString(),source:'Chrome fake media device with synthetic WAV: quiet, loud, quiet. Physical laptop microphone and audible speaker output NOT tested.',results:[]};
let server,browser,page;
function pass(name){report.results.push({name,status:'PASS'});console.log('PASS',name);}
function toneFile(file){
 const rate=48000,seconds=42,frames=rate*seconds,buffer=Buffer.alloc(44+frames*2);
 buffer.write('RIFF');buffer.writeUInt32LE(buffer.length-8,4);buffer.write('WAVEfmt ',8);buffer.writeUInt32LE(16,16);buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(1,22);buffer.writeUInt32LE(rate,24);buffer.writeUInt32LE(rate*2,28);buffer.writeUInt16LE(2,32);buffer.writeUInt16LE(16,34);buffer.write('data',36);buffer.writeUInt32LE(frames*2,40);
 for(let i=0;i<frames;i++){const time=i/rate,amplitude=time>=2&&time<18?0.5:0.001;buffer.writeInt16LE(Math.round(amplitude*Math.sin(2*Math.PI*440*time)*32767),44+i*2);}fs.writeFileSync(file,buffer);
}
(async()=>{try{
 fs.mkdirSync(output,{recursive:true});const wav=path.join(temp,'test-tone.wav');toneFile(wav);
 server=spawn(process.execPath,['middleware/server.cjs'],{cwd:root,env:{...process.env,PORT:'18087',DATA_DIR:path.join(temp,'data'),MQTT_GROUP:group,TELEGRAM_BOT_TOKEN:'',TELEGRAM_CHAT_ID:''},windowsHide:true,stdio:'ignore'});
 let ready=false;for(let i=0;i<70;i++){try{const s=await(await fetch(base+'/api/state')).json();if(s.group===group){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}assert(ready);
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+wav,'--mute-audio']});report.browser=browser.version();
 const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
 await context.addInitScript(()=>{
  window.__micStreams=[];window.__micRequests=0;window.__beepOscillators=0;window.__alarmOutputPeak=0;
  const getUserMedia=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia=async options=>{window.__micRequests++;try{const stream=await getUserMedia(options);window.__micStreams.push(stream);return stream;}catch(error){window.__micTestError=error.name+': '+error.message;throw error;}};
  const NativeAudioContext=window.AudioContext;window.AudioContext=class extends NativeAudioContext{
   constructor(...args){try{super(...args);}catch(error){window.__micTestError=error.stack;throw error;}}
   createOscillator(){window.__beepOscillators++;return super.createOscillator();}
   createGain(){const gain=super.createGain(),connect=gain.connect.bind(gain);gain.connect=(target,...args)=>{
    if(target===this.destination){const meter=this.createAnalyser(),buffer=new Float32Array(meter.fftSize);connect(meter);const timer=setInterval(()=>{if(this.state==='closed'){clearInterval(timer);return;}meter.getFloatTimeDomainData(buffer);for(const v of buffer)window.__alarmOutputPeak=Math.max(window.__alarmOutputPeak,Math.abs(v));},20);}
    return connect(target,...args);
   };return gain;}
  };
 });
 page=await context.newPage();const errors=[],posts=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.method()==='POST')posts.push(r.url());});
 await page.goto(base+'/mic?node=N01');
 assert.equal(await page.locator('#noise').innerText(),'—');assert.equal(await page.evaluate(()=>window.__micRequests),0);assert(await page.locator('#stopMic').isDisabled());
 pass('Microphone stays off and no reading is invented before a user click');
 await page.locator('#startMic').click();await page.waitForFunction(()=>document.getElementById('micStatus').textContent.startsWith('Đang thu')||!document.getElementById('startMic').disabled);
 assert(await page.locator('#startMic').isDisabled(),await page.evaluate(()=>window.__micTestError||document.getElementById('micStatus').textContent));
 await page.waitForFunction(()=>document.getElementById('noise').textContent!=='—');pass('Chrome getUserMedia supplies PCM through the actual Web Audio graph');
 assert.equal(await page.locator('nav a[href^="/real"]').count(),0);
 await page.locator('#testSound').click();await page.waitForFunction(()=>window.__alarmOutputPeak>0.05);
 assert.equal(await page.evaluate(()=>window.__beepOscillators),1);pass('Test speaker button produces non-zero output PCM with the new audible envelope');
 await page.waitForFunction(()=>Number(document.getElementById('holdProgress').value)>0,{},{timeout:15000});
 await new Promise(r=>setTimeout(r,4200));assert.equal(await page.locator('#micIncidents tr').count(),0);assert(await page.locator('#alarm').isHidden());pass('A loud input does not raise an alarm before five seconds');
 await page.waitForFunction(()=>!document.getElementById('alarm').hidden,{},{timeout:7000});
 assert.equal(await page.locator('#micIncidents tr').count(),1);assert.equal(await page.evaluate(()=>window.__beepOscillators),2);
 const level=Number(await page.locator('#noise').innerText());assert(level> -20&&level< -3);
 await page.screenshot({path:path.join(output,'mic-alarm-desktop.png'),fullPage:true});pass('At five seconds, one visible alarm and a five-second beep are produced');
 await new Promise(r=>setTimeout(r,800));assert.equal(await page.locator('#micIncidents tr').count(),1);assert.equal(await page.evaluate(()=>window.__beepOscillators),2);pass('A sustained episode keeps one incident and does not beep every sample');
 await page.waitForFunction(()=>window.__beepOscillators>=3);pass('An active alarm repeats its audible reminder after its five-second tone and one-second pause');
 await page.locator('#soundEnabled').uncheck();const mutedCount=await page.evaluate(()=>window.__beepOscillators);await new Promise(r=>setTimeout(r,2300));assert.equal(await page.evaluate(()=>window.__beepOscillators),mutedCount);assert(await page.locator('#alarm').isVisible());pass('Disabling sound stops repeated tones while retaining the visible alarm');
 await page.waitForFunction(()=>document.getElementById('level').textContent==='Dưới ngưỡng cảnh báo',{},{timeout:15000});
 assert(await page.locator('#alarm').isHidden());assert.match(await page.locator('#micIncidents').innerText(),/Đã xuống dưới ngưỡng/);pass('Quiet input clears the hold and marks the incident recovered');
 await page.locator('#micThreshold').fill('5');await page.locator('#applyThreshold').click();assert.match(await page.locator('#thresholdStatus').innerText(),/−90 đến 0/);
 await page.locator('#micThreshold').fill('-20');await page.locator('#applyThreshold').click();assert.match(await page.locator('#thresholdStatus').innerText(),/Đã đặt -20/);pass('Relative dBFS threshold is editable and invalid thresholds are rejected');
 await page.locator('#stationSelect').selectOption('N02');await page.waitForFunction(()=>document.getElementById('stationName').textContent.startsWith('N02'));
 assert.equal(await page.locator('#noise').innerText(),'—');assert.equal(await page.evaluate(()=>window.__micStreams.flatMap(s=>s.getTracks()).filter(t=>t.readyState==='live').length),0);assert(await page.locator('#stopMic').isDisabled());
 pass('Changing station releases the stream and leaves the new station without an invented reading');
 await page.locator('#stationSelect').selectOption('N01');const downloadPromise=page.waitForEvent('download');await page.locator('#exportMic').click();const download=await downloadPromise;const csvFile=path.join(output,'mic-N01.csv');await download.saveAs(csvFile);
 const csv=fs.readFileSync(csvFile,'utf8');assert(csv.includes('dbfs_rms,threshold_dbfs'));assert(csv.includes('laptop-microphone'));assert(csv.trim().split('\n').slice(1).every(row=>row.startsWith('N01,')));pass('CSV contains only selected-station scalar dBFS measurements and source labels');
 await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:path.join(output,'mic-mobile.png'),fullPage:true});
 await page.setViewportSize({width:320,height:740});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));pass('Mic controls and chart fit 390px and 320px viewports');
 const denied=await browser.newContext();await denied.addInitScript(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('test denial','NotAllowedError');};});const deniedPage=await denied.newPage();await deniedPage.goto(base+'/mic');await deniedPage.locator('#startMic').click();await deniedPage.waitForFunction(()=>document.getElementById('micStatus').textContent.includes('Chưa được cấp quyền'));assert(await deniedPage.locator('#startMic').isEnabled());pass('Permission denial is explained and the user can retry');await denied.close();
 assert.deepEqual(errors,[]);assert.deepEqual(posts,[]);pass('No page JavaScript errors and no audio or measurements posted to the server');report.status='PASS';
}catch(e){report.status='FAIL';report.error=e.stack;console.error(e.message);process.exitCode=1;if(page)await page.screenshot({path:path.join(output,'failure.png'),fullPage:true}).catch(()=>{});}
finally{
 if(browser)await browser.close();if(server&&server.exitCode===null)await new Promise(resolve=>{server.once('exit',resolve);server.kill();});
 const file=path.join(root,'data/verification/mic-review.json');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(report,null,2));console.log('Evidence:',file);
}})();
