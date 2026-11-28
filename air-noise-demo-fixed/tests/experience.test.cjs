const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function page(mode){
 let now=100000;const intervals=[],requests=[],html=fs.readFileSync('website/experience.html','utf8');
 class El{constructor(){this.children=[];this.events={};this.dataset={};this.value='40';}get valueAsNumber(){return Number(this.value);}append(...items){this.children.push(...items);}replaceChildren(){this.children=[];}setAttribute(){}addEventListener(k,fn){this.events[k]=fn;}getBoundingClientRect(){return {width:700};}getContext(){return new Proxy({},{get:()=>()=>{}});}}
 const els=new Map([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new El()]));
 class FakeDate extends Date{constructor(value){super(value===undefined?now:value);}static now(){return now;}}
 const context={document:{getElementById(id){assert(els.has(id),id);return els.get(id);},querySelectorAll(){return [];},createElement(){return new El();}},location:{pathname:mode,href:'http://localhost'+mode,search:''},history:{replaceState(){}},URL,URLSearchParams,window:{addEventListener(){}},Date:FakeDate,Intl,crypto:{randomUUID:()=>String(now)},devicePixelRatio:1,setInterval(fn,ms){intervals.push({fn,ms});},setTimeout(){},fetch:async url=>{requests.push(url);return {ok:true,json:async()=>({online:false,latest:null,series:[],stations:[],incidents:[],commands:[],topic:'iot/test/airnoise-real'})};}};
 vm.createContext(context);vm.runInContext(fs.readFileSync('website/noise-policy.js','utf8'),context);vm.runInContext(fs.readFileSync('website/station-picker.js','utf8'),context);vm.runInContext(fs.readFileSync('website/experience.js','utf8'),context);
 return {els,requests,advance(ms){now+=ms;intervals.find(x=>x.ms===1000).fn();}};
}
test('browser demo opens and recovers red incident, keeps stations separate, makes no network requests',()=>{
 const p=page('/demo');p.els.get('red').events.click();p.advance(15000);assert.equal(p.els.get('incidents').children.length,1);assert.match(p.els.get('level').textContent,/Đỏ/);
 p.els.get('stations').children[1].events.click();assert.equal(p.els.get('incidents').children.length,0);assert.equal(p.els.get('noise').textContent,'40.0');
 p.els.get('stations').children[0].events.click();p.els.get('quiet').events.click();p.advance(15000);assert.equal(p.els.get('incidents').children[0].children[2].textContent,'Đã phục hồi');assert.equal(p.requests.length,0);
});
test('retired real path uses the demo UI without requesting sensor data',()=>{
 const p=page('/real');assert.equal(p.els.get('noise').textContent,'40.0');assert.equal(p.els.get('demoControls').hidden,false);assert.equal(p.requests.length,0);
});
