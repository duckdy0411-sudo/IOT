const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {Telegram}=require('../middleware/telegram.cjs');
const {incidentReport}=require('../middleware/incident-report.cjs');
function setup(t,fetcher,configured=true){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'noise-telegram-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));let now=1000;const options={file:path.join(dir,'outbox.json'),token:configured?'TEST_TOKEN':'',chatId:'12345',fetcher,clock:()=>now};return {options,setTime:x=>now=x,bot:new Telegram(options)};}
const event={id:'event-1',node:'N03',type:'incident_open',at:1000,startedAt:0,noise:80,peak:85,limit:68};
test('disabled Telegram sends nothing and does not enqueue past events',async t=>{let calls=0;const {bot}=setup(t,async()=>{calls++;},false);bot.record(event);await bot.tick();assert.equal(calls,0);assert.equal(bot.items.length,0);});
test('one notification per event, persisted across restart, private target and no token in API',async t=>{const requests=[];const x=setup(t,async(url,options)=>{requests.push(JSON.parse(options.body));return {ok:true,json:async()=>({ok:true})};});x.bot.record(event);x.bot.record(event);await x.bot.tick();const restored=new Telegram(x.options);restored.record(event);await restored.tick();assert.equal(requests.length,1);assert.equal(requests[0].chat_id,'12345');assert.match(requests[0].text,/N03/);assert.match(requests[0].text,/85/);assert.equal(restored.snapshot('N03').items[0].status,'sent');assert(!JSON.stringify(restored.snapshot('N03')).includes('TEST_TOKEN'));assert.equal(restored.snapshot('N01').items.length,0);});
test('Telegram retries after rate limit and recovers from network failure',async t=>{let calls=0;const x=setup(t,async()=>{calls++;if(calls===1)return {ok:false,status:429,json:async()=>({parameters:{retry_after:20}})};if(calls===2)throw Error('secret URL');return {ok:true,json:async()=>({ok:true})};});x.bot.record(event);await x.bot.tick();x.setTime(20000);await x.bot.tick();assert.equal(calls,1);x.setTime(21000);await x.bot.tick();assert(!JSON.stringify(x.bot.snapshot('N03')).includes('secret'));x.setTime(40000);await x.bot.tick();assert.equal(x.bot.items[0].status,'sent');});
test('invalid credentials stop retry and recovery is a separate notification',async t=>{const x=setup(t,async()=>({ok:false,status:401,json:async()=>({ok:false})}));x.bot.record(event);await x.bot.tick();assert.equal(x.bot.items[0].status,'failed');x.bot.record({...event,id:'recovery-1',incidentId:event.id,type:'incident_recovered'});assert.equal(x.bot.items.length,2);assert.match(x.bot.items[1].text,/event-1/);});
test('queued recovery cannot overtake its opening alert during network retry',async t=>{
 const messages=[];let fail=true;const x=setup(t,async(_url,options)=>{if(fail){fail=false;throw Error('offline');}messages.push(JSON.parse(options.body).text);return {ok:true,json:async()=>({ok:true})};});
 x.bot.record(event);await x.bot.tick();x.bot.record({...event,id:'recovery-1',incidentId:event.id,type:'incident_recovered'});
 await x.bot.tick();assert.equal(messages.length,0);x.setTime(6000);await x.bot.tick();await x.bot.tick();assert.equal(messages.length,2);assert.match(messages[0],/CẢNH BÁO ĐỎ/);assert.match(messages[1],/ĐÃ VỀ XANH/);
});
test('corrupt or invalid Telegram outbox is preserved without stopping future delivery',async t=>{
 for(const raw of ['{"items":','null','{}','[null]','[{"id":"incomplete"}]']){
  await t.test(raw,async t=>{
   let calls=0;const warnings=[];
   const x=setup(t,async()=>{calls++;return {ok:true,json:async()=>({ok:true})};});
   fs.writeFileSync(x.options.file,raw);
   const bot=new Telegram({...x.options,warn:message=>warnings.push(message)});
   assert.equal(bot.items.length,0);assert.equal(warnings.length,1);
   assert(!warnings[0].includes('TEST_TOKEN'));assert(!fs.existsSync(x.options.file));
   const backups=fs.readdirSync(path.dirname(x.options.file)).filter(name=>name.startsWith('outbox.json.corrupt-'));
   assert.equal(backups.length,1);assert.equal(fs.readFileSync(path.join(path.dirname(x.options.file),backups[0]),'utf8'),raw);
   bot.record(event);await bot.tick();assert.equal(calls,1);
   const restored=new Telegram({...x.options,warn:message=>warnings.push(message)});
   restored.record(event);await restored.tick();assert.equal(calls,1);assert.equal(restored.items[0].status,'sent');assert.equal(warnings.length,1);
  });
 }
});
test('incident print report escapes input and marks missing duration',()=>{const html=incidentReport({...event,interrupted:true,status:'recovered'},'<script>');assert(!html.includes('<script>'));assert(html.includes('&lt;script&gt;'));assert(html.includes('Không đủ dữ liệu'));assert(html.includes('window.print()'));});
