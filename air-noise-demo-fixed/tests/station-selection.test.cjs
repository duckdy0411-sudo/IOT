const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const settle=()=>new Promise(r=>setImmediate(r));
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
function page({path='/',node='N01',fetcher}={}){
 const experience=path!=='/',html=fs.readFileSync(experience?'website/experience.html':'website/station.html','utf8');
 class El{
  constructor(){this.children=[];this.events={};this.dataset={};this.attributes={};this.value='40';this.textContent='';}
  get valueAsNumber(){return Number(this.value);}append(...items){this.children.push(...items);}replaceChildren(){this.children=[];}
  setAttribute(k,v){this.attributes[k]=v;}getAttribute(k){return this.attributes[k];}addEventListener(k,fn){this.events[k]=fn;}
  getBoundingClientRect(){return {width:700};}getContext(){return new Proxy({},{get:()=>()=>{}});}
 }
 const els=new Map([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new El()]));
 const actions=[...html.matchAll(/<button ([^>]*data-action[^>]*)>/g)].map(m=>{const b=new El();for(const a of m[1].matchAll(/data-([\w-]+)="([^"]*)"/g))b.dataset[a[1]]=a[2];return b;});
 const nav=['/','/demo','/mic'].map(href=>{const a=new El();a.attributes.href=href;return a;});
 const sites=['N01','N02','N03','N04'].map((id,i)=>({id,name:id,online:true,latest:{node:id,noise:41+i,at:Date.now(),level:0,inputSource:'web'}}));
 const snapshot=id=>({node:id,online:true,latest:sites.find(x=>x.id===id).latest,series:[],stations:sites,incidents:[],commands:[],events:[],limit:68,broker:true,subscribed:true});
 const intervals=[],timers=new Map(),requests=[],posts=[],location=new URL('http://localhost'+path+'?node='+node);let timer=0;
 const context={document:{getElementById:id=>els.get(id),createElement:()=>new El(),querySelectorAll:selector=>selector==='nav a'?nav:selector==='[data-action]'?actions:[]},window:{addEventListener(){}},location,history:{replaceState(_a,_b,url){location.href=new URL(url,location.href).href;}},URL,URLSearchParams,Date,Intl,crypto:{randomUUID:()=>String(Date.now())},devicePixelRatio:1,
  setInterval:fn=>intervals.push(fn),setTimeout(fn){timers.set(++timer,fn);return timer;},clearTimeout:id=>timers.delete(id),
  async fetch(url,opt){requests.push(url);const post=opt?.method==='POST'?opt:undefined;if(post)posts.push(JSON.parse(post.body));if(fetcher)return fetcher(url,post,snapshot);return {ok:true,json:async()=>post?{id:'command-'+posts.length,...posts.at(-1)}:snapshot(new URL(url,location).searchParams.get('node'))};}};
 vm.createContext(context);vm.runInContext(fs.readFileSync('website/noise-policy.js','utf8'),context);vm.runInContext(fs.readFileSync('website/station-picker.js','utf8'),context);vm.runInContext(fs.readFileSync(experience?'website/experience.js':'website/station.js','utf8'),context);
 return {els,actions,nav,sites,requests,posts,location,intervals,async choose(id){els.get('stationSelect').value=id;els.get('stationSelect').events.change();await settle();},async flush(){for(const [id,fn]of [...timers]){timers.delete(id);await fn();}await settle();}};
}
test('station picker stays available without middleware and retains focus targets across polls',async()=>{
 const p=page({node:'N04',fetcher:async()=>{throw Error('offline');}});await settle();
 const cards=p.els.get('fleet').children.slice();assert.equal(cards.length,4);assert(p.els.get('stationName').textContent.startsWith('N04'));
 await p.choose('N02');assert(p.els.get('stationName').textContent.startsWith('N02'));assert.equal(p.els.get('noise').textContent,'—');assert(p.els.get('noiseSlider').disabled);
 assert.equal(p.location.search,'?node=N02');assert(p.nav.every(a=>a.href.endsWith('?node=N02')));
 await p.intervals[0]();assert.deepEqual(p.els.get('fleet').children,cards);assert(cards.every(b=>!b.disabled));
});
test('late telemetry cannot overwrite a newly selected station',async()=>{
 const delayed=deferred();const p=page({fetcher:async(url,opt,snapshot)=>{const node=new URL(url,'http://localhost').searchParams.get('node');if(node==='N01')await delayed.promise;return {ok:true,json:async()=>snapshot(node)};}});
 await p.choose('N03');assert(p.els.get('stationName').textContent.startsWith('N03'));assert.equal(p.els.get('noise').textContent,'43.0');
 delayed.resolve();await settle();assert(p.els.get('stationName').textContent.startsWith('N03'));assert.equal(p.els.get('noise').textContent,'43.0');
});
test('switching while a slider request and mute are pending never retargets either command',async()=>{
 const delayed=deferred();const p=page({fetcher:async(url,opt,snapshot)=>{if(opt){const body=JSON.parse(opt.body);if(body.action==='set_noise')await delayed.promise;return {ok:true,json:async()=>({id:'command-'+body.action,...body})};}return {ok:true,json:async()=>snapshot(new URL(url,'http://localhost').searchParams.get('node'))};}});
 await settle();p.els.get('noiseSlider').value='77';p.els.get('noiseSlider').events.input();const flushing=p.flush();await settle();
 const mute=p.actions.find(b=>b.dataset.action==='mute').events.click();await p.choose('N04');
 assert(p.els.get('stationName').textContent.startsWith('N04'));assert.equal(p.els.get('stationSelect').value,'N04');
 delayed.resolve();await flushing;await mute;assert.equal(p.posts.length,2);assert(p.posts.every(c=>c.node==='N01'));assert.match(p.els.get('commandResult').textContent,/N04/);
});
test('demo dropdown selects all four nodes and preserves independent readings',async()=>{
 const demo=page({path:'/demo',node:'N03'});assert(demo.els.get('stationName').textContent.startsWith('N03'));demo.els.get('red').events.click();
 for(const id of ['N01','N02','N04']){await demo.choose(id);assert.equal(demo.els.get('noise').textContent,'40.0');}
 await demo.choose('N03');assert.match(demo.els.get('level').textContent,/Đỏ/);assert.equal(demo.requests.length,0);
});
