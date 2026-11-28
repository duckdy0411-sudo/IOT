// Controlled TLS disconnect, then real Telegram delivery after outbox reload.
// Does not cut the computer's Internet and never fabricates a noise incident.
const fs=require('node:fs'),path=require('node:path'),https=require('node:https'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {Telegram}=require('../middleware/telegram.cjs');
const root=path.resolve(__dirname,'..');process.loadEnvFile(path.join(root,'.env'));
const directory=path.join(root,'data/verification');fs.mkdirSync(directory,{recursive:true});
const id=randomUUID(),file=path.join(directory,'telegram-transport-outbox.json');
let tlsConnected=false;const proof={at:new Date().toISOString(),scope:'Controlled TLS socket disconnect for one diagnostic message; not a whole-computer Internet outage',results:[]};
function interruptedFetch(url){return new Promise((_resolve,reject)=>{
 const request=https.request(url,{method:'POST'},()=>reject(Error('Unexpected HTTP response')));
 request.on('socket',socket=>socket.once('secureConnect',()=>{tlsConnected=true;request.destroy(Error('Controlled disconnect before sending diagnostic payload'));}));
 request.on('error',reject);request.setTimeout(12000,()=>request.destroy(Error('TLS timeout')));
 // No request.end/write: wait for TLS, then close before sending an HTTP body.
});}
(async()=>{try{
 const options={file,token:process.env.TELEGRAM_BOT_TOKEN,chatId:process.env.TELEGRAM_CHAT_ID};
 assert(options.token&&/^[1-9]\d*$/.test(options.chatId||''),'Private Telegram configuration missing');
 const first=new Telegram({...options,fetcher:interruptedFetch});
 assert(!first.items.some(x=>x.status==='queued'),'Previous diagnostic is still queued; do not duplicate it');
 first.items.push({id,incidentId:id,node:'N01',simulated:true,text:'NOISEWATCH · KIỂM TRA GỬI LẠI\nĐây là tin kiểm tra kết nối, không phải sự cố tiếng ồn.\nHệ thống chủ động ngắt kết nối TLS ở lần thử đầu, lưu hàng đợi, nạp lại và thử gửi thật.\nKhông ngắt Internet của máy hay kết nối Wokwi.',status:'queued',attempts:0,nextAt:Date.now(),at:Date.now()});first.save();
 await first.tick();assert(tlsConnected,'Could not establish Telegram TLS; test inconclusive');assert.equal(first.items.at(-1).status,'queued');assert.equal(first.items.at(-1).attempts,1);
 proof.results.push({name:'Real TLS connection interrupted; message persisted queued',status:'PASS'});console.log('PASS TLS disconnect saved pending message');
 const resumed=new Telegram(options);assert.equal(resumed.items.at(-1).status,'queued');
 const wait=Math.max(0,resumed.items.at(-1).nextAt-Date.now())+100;await new Promise(resolve=>setTimeout(resolve,wait));await resumed.tick();
 const item=resumed.items.at(-1);assert.equal(item.status,'sent',item.error||'Telegram did not accept retry');assert.equal(item.attempts,2);
 proof.results.push({name:'Reloaded outbox; Telegram accepted real retry',status:'PASS',attempts:item.attempts,sentAt:item.sentAt});proof.status='PASS';console.log('PASS Reloaded outbox sent diagnostic on second attempt');
}catch(e){proof.status='FAIL';proof.reason=e.message;console.error(e.message);process.exitCode=1;}
fs.writeFileSync(path.join(directory,'telegram-transport-retry.json'),JSON.stringify(proof,null,2));})();
