const fs=require('node:fs'),path=require('node:path');
const file=path.join(__dirname,'..','.env');if(fs.existsSync(file))process.loadEnvFile(file);
async function main(){
 const token=process.env.TELEGRAM_BOT_TOKEN;if(!token)throw Error('Điền TELEGRAM_BOT_TOKEN trong .env trước.');
 const r=await fetch(`https://api.telegram.org/bot${token}/getUpdates`,{signal:AbortSignal.timeout(10000)});const data=await r.json();
 if(!r.ok||!data.ok)throw Error('Không đọc được Telegram. Kiểm tra token và dùng bot riêng cho đồ án.');
 const chats=new Map();for(const u of data.result){const chat=u.message?.chat;if(chat?.type==='private')chats.set(chat.id,{chatId:chat.id,name:chat.first_name||chat.username||'Tin nhắn riêng'});}
 if(!chats.size)console.log('Chưa thấy tin nhắn riêng. Mở bot của bạn, bấm Start và nhắn hello, sau đó chạy lại.');
 else console.log(JSON.stringify([...chats.values()],null,2));
}
main().catch(e=>{console.error(e.message.includes('token')?e.message:'Không lấy được Chat ID. Kiểm tra cấu hình và kết nối mạng.');process.exitCode=1;});
