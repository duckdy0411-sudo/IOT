const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {IncidentStore}=require('../middleware/incident-store.cjs');
test('incident journal survives noisy command history and restart',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'noise-incidents-')),file=path.join(dir,'incidents.jsonl'),legacy=path.join(dir,'events.jsonl');
 const open={id:'incident-a',node:'N02',type:'incident_open',at:15000,startedAt:0,limit:68,peak:90};
 fs.writeFileSync(legacy,[JSON.stringify(open),...Array.from({length:400},(_,i)=>JSON.stringify({type:'command_sent',id:i}))].join('\n'));
 let store=new IncidentStore(file,legacy);assert.equal(store.list('N02').length,1);assert.equal(store.list('N01').length,0);assert.equal(store.list('N02')[0].status,'unconfirmed');
 const active={...open,peak:95};assert.equal(store.list('N02',active)[0].peak,95);assert.equal(store.list('N02',active)[0].status,'open');
 store.record({type:'incident_interrupted',node:'N02',incidentId:'incident-a',at:40000,peak:95,reason:'device_offline'});
 store.record({type:'incident_recovered',node:'N02',incidentId:'incident-a',at:90000,recoveredAt:75000,peak:95,interrupted:true,durationMs:null});
 fs.appendFileSync(file,'{broken-last-line');store=new IncidentStore(file,legacy);
 const row=store.list('N02')[0];assert.equal(row.status,'recovered');assert.equal(row.peak,95);assert(row.interrupted);assert.equal(row.durationMs,null);assert.equal(store.items.size,1);
 store.record({id:'incident-b',node:'N01',type:'incident_open',at:110000,startedAt:95000,limit:68,peak:80});
 store=new IncidentStore(file,legacy);assert.equal(store.items.size,2);assert.equal(store.list('N01')[0].id,'incident-b');
});
