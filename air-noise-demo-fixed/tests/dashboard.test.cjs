const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
test('dashboard selects a station and never sends an old queued slider value to another station',async()=>{
 const html=fs.readFileSync('website/station.html','utf8'),ids=new Set([...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]));
 class El{
  constructor(){this.value='40';this.dataset={};this.style={};this.children=[];this.events={};}
  get valueAsNumber(){return Number(this.value);}
  addEventListener(k,fn){this.events[k]=fn;}setAttribute(){}append(...items){this.children.push(...items);}replaceChildren(){this.children=[];}
  getBoundingClientRect(){return {width:500};}
  getContext(){return new Proxy({},{get:()=>()=>{}});}
 }
 const els=new Map([...ids].map(id=>[id,new El()]));
 const buttons=[...html.matchAll(/<button ([^>]*data-action[^>]*)>/g)].map(m=>{const b=new El();for(const a of m[1].matchAll(/data-([\w-]+)="([^"]*)"/g))b.dataset[a[1]]=a[2];return b;});
 let next=0;const timers=new Map(),posts=[];
 const names=['N01','N02','N03','N04'];
 const snapshots=Object.fromEntries(names.map((node,i)=>[node,{node,online:true,latest:{node,noise:40+i,at:Date.now(),level:0,inputSource:'web'},series:[],commands:[],events:[],limit:68,rules:{},broker:true,subscribed:true,group:'test'}]));
 for(const s of Object.values(snapshots))s.stations=names.map(node=>({id:node,name:node,online:true,latest:snapshots[node].latest}));
 snapshots.N01.incidents=[{id:'incident-test',startedAt:1000,peak:85,limit:68,status:'open'}];
 snapshots.N01.telegram={enabled:true,items:[{id:'message-test',incidentId:'incident-test',at:1000,status:'sent'}]};
 const context={document:{getElementById(id){assert(ids.has(id),'Missing HTML element '+id);return els.get(id);},querySelectorAll(selector){return selector==='[data-action]'?buttons:[];},createElement(){return new El();}},window:{addEventListener(){}},location:{href:'http://localhost/',search:''},history:{replaceState(){}},URL,URLSearchParams,devicePixelRatio:1,console,
  setInterval(){},setTimeout(fn){timers.set(++next,fn);return next;},clearTimeout(id){timers.delete(id);},
  async fetch(url,opt){if(url.startsWith('/api/state'))return {ok:true,json:async()=>snapshots[new URL(url,'http://localhost').searchParams.get('node')]};posts.push(JSON.parse(opt.body));return {ok:true,json:async()=>({id:'test-command',...posts.at(-1)})};}};
 vm.createContext(context);vm.runInContext(fs.readFileSync('website/noise-policy.js','utf8'),context);vm.runInContext(fs.readFileSync('website/station-picker.js','utf8'),context);vm.runInContext(fs.readFileSync('website/station.js','utf8'),context);
 const settle=()=>new Promise(r=>setImmediate(r));await settle();assert.equal(els.get('fleet').children.length,4);
 assert.match(els.get('telegramStatus').textContent,/Đã cấu hình/);
 assert.equal(els.get('incidentRows').children[0].children.at(-1).children[0].href,'/api/incident-report?node=N01&id=incident-test');
 assert.equal(els.get('telegramRows').children.length,1);
 els.get('fleet').children[2].events.click();await settle();assert(els.get('stationName').textContent.startsWith('N03'));
 for(const v of ['70','75','80']){els.get('noiseSlider').value=v;els.get('noiseSlider').events.input();}
 for(const [id,fn]of [...timers]){timers.delete(id);await fn();}await settle();
 assert.equal(posts.length,1);assert.equal(posts[0].node,'N03');assert.equal(posts[0].noise,80);
 els.get('noiseSlider').value='90';els.get('noiseSlider').events.input();
 els.get('fleet').children[1].events.click();await settle();
 for(const [id,fn]of [...timers]){timers.delete(id);await fn();}await settle();
 assert.equal(posts.length,1);assert(els.get('stationName').textContent.startsWith('N02'));
 const mute=buttons.find(b=>b.dataset.action==='mute');await mute.events.click();
 assert.equal(posts.at(-1).node,'N02');assert.equal(posts.at(-1).action,'mute');
});
