import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import {PresentationFile,FileBlob} from '@oai/artifact-tool';
const root='C:/Users/Admin/Downloads/IOT_DT24/IOT_DT24/air-noise-demo-fixed';
const build=root+'/tmp/presentation-code-update';
const final=root+'/output/presentation/NoiseWatch-23-slide-Node-RED.pptx';
const p=await PresentationFile.importPptx(await FileBlob.load(final));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const checks=[];
await fs.mkdir(build+'/node-red-final-renders',{recursive:true});
for(const [i,s]of p.slides.items.entries()){
 const name=`slide-${String(i+1).padStart(2,'0')}.png`;
 const png=await p.export({slide:s,format:'png',scale:1});
 const bytes=new Uint8Array(await png.arrayBuffer());
 await fs.writeFile(build+'/node-red-final-renders/'+name,bytes);
 checks.push({slide:i+1,identical:hash(bytes)===hash(await fs.readFile(build+'/node-red-renders/'+name))});
}
if(p.slides.items.length!==23||checks.some(c=>!c.identical))throw new Error(JSON.stringify(checks));
await fs.writeFile(build+'/node-red-roundtrip.json',JSON.stringify({slideCount:23,checks,sha256:hash(await fs.readFile(final)),delivery:final,originalLocked:true},null,2));
console.log('Verified 23 identical slide renders; final PPTX ready.');

