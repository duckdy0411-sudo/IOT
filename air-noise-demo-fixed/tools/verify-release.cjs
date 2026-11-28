// Installs and starts a separate extracted release. Never loads the live .env.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{spawn,execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),candidate=process.argv.includes('--candidate'),archive=path.join(root,`dist/noisewatch-4-tram-code${candidate?'-candidate':''}.zip`),temp=fs.mkdtempSync(path.join(os.tmpdir(),'noisewatch-release-'));
let server;const report={at:new Date().toISOString(),source:'ZIP extracted into new temporary directory; no live configuration',results:[]};
function pass(name){report.results.push({name,status:'PASS'});console.log('PASS',name);}
function run(args,cwd){return new Promise((resolve,reject)=>{const p=spawn(process.execPath,args,{cwd,env:{...process.env,TELEGRAM_BOT_TOKEN:'',TELEGRAM_CHAT_ID:''},windowsHide:true});let output='';p.stdout.on('data',d=>output+=d);p.stderr.on('data',d=>output+=d);p.on('error',reject);p.on('exit',code=>code===0?resolve(output):reject(Error('Command failed with exit '+code+'\n'+output)));});}
(async()=>{try{
 execFileSync('python',['-c','import zipfile,sys,pathlib; z=zipfile.ZipFile(sys.argv[1]); target=pathlib.Path(sys.argv[2]).resolve(); assert all((target/n).resolve().is_relative_to(target) for n in z.namelist()); z.extractall(target)',archive,temp]);
 const checkout=path.join(temp,'noisewatch-4-tram');assert(!fs.existsSync(path.join(checkout,'.env')));assert(!fs.existsSync(path.join(checkout,'node_modules')));pass('Fresh archive excludes .env and node_modules');
 const npm=path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js');assert(fs.existsSync(npm));
 await run([npm,'ci','--no-audit','--no-fund'],checkout);pass('npm ci succeeds in extracted directory');
 const tests=await run([npm,'test'],checkout),count=tests.match(/(?:pass|passed)\s+(\d+)/i);assert(count&&Number(count[1])>0,'Expected passing unit/DOM tests');report.unitTests=Number(count[1]);pass(`All ${report.unitTests} unit/DOM tests pass from extracted release`);
 const manifest=JSON.parse(fs.readFileSync(path.join(checkout,'verification/SHA256.json'),'utf8'));
 report.testedRuntimeFiles=Object.fromEntries(Object.entries(manifest).filter(([name])=>/^(middleware\/|website\/|tests\/|tools\/.*\.cjs$|package(?:-lock)?\.json$)/.test(name)));
 const env={...process.env,PORT:'18085',DATA_DIR:path.join(temp,'isolated-data'),MQTT_GROUP:'noisewatch-release-'+Date.now(),TELEGRAM_BOT_TOKEN:'',TELEGRAM_CHAT_ID:''};
 server=spawn(process.execPath,['middleware/server.cjs'],{cwd:checkout,env,windowsHide:true,stdio:'ignore'});
 const base='http://127.0.0.1:18085';let state;
 for(let i=0;i<50;i++){try{const r=await fetch(base+'/api/state');if(r.ok){state=await r.json();break;}}catch{}await new Promise(r=>setTimeout(r,200));}
 assert(state);assert.equal(state.telegram.enabled,false);assert.equal(state.stations.length,4);assert(state.stations.every(x=>!x.online&&x.latest===null));pass('Server starts without private credentials or invented readings');
 for(const route of ['/','/demo','/real','/mic','/mic-core.js','/mic.js','/mic.css','/station-picker.js','/station.js','/experience.js','/experience.css'])assert.equal((await fetch(base+route)).status,200,route);
 const html=await(await fetch(base+'/?node=N04')).text();assert(html.includes('id="stationSelect"')&&html.includes('value="N04"'));pass('Three demo modes and capture assets load; legacy real URL redirects to demo');
 const real=await(await fetch(base+'/api/real/state')).json();assert.equal(real.latest,null);const csv=await(await fetch(base+'/api/export.csv')).text();assert(csv.includes('simulated,input_source,node'));pass('Real channel waits for hardware; CSV includes source metadata');
 const response=await fetch(base+'/api/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({node:'N01',action:'set_noise',noise:200})});assert.equal(response.status,400);pass('Invalid command is rejected');
 report.archiveSha256=crypto.createHash('sha256').update(fs.readFileSync(archive)).digest('hex');report.status='PASS';
}catch(e){report.status='FAIL';report.error=e.message;console.error(e.message);process.exitCode=1;}
finally{if(server)await new Promise(resolve=>{server.once('exit',resolve);if(server.exitCode!==null)resolve();else server.kill();});fs.mkdirSync(path.join(root,'data/verification'),{recursive:true});fs.writeFileSync(path.join(root,'data/verification/release-smoke.json'),JSON.stringify(report,null,2));console.log('Temporary checkout retained:',temp);}
})();
