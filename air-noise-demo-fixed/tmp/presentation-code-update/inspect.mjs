import fs from 'node:fs/promises';
import {PresentationFile,FileBlob} from '@oai/artifact-tool';
const root='C:/Users/Admin/Downloads/IOT_DT24/IOT_DT24/air-noise-demo-fixed';
const build=root+'/tmp/presentation-code-update';
const p=await PresentationFile.importPptx(await FileBlob.load(root+'/output/presentation/NoiseWatch-23-slide-Theo-mau-Nhom19.pptx'));
await fs.mkdir(build+'/source-renders',{recursive:true});
const summary=[];
for(const [i,s]of p.slides.items.entries()){
 summary.push({slide:i+1,shapes:s.shapes.items.map((x,j)=>({index:j,name:x.name,text:String(x.text),frame:x.toSnapshot().frame})),images:s.images.items.map((x,j)=>({index:j,id:x.id,frame:x.frame})),tables:s.tables.items.map(t=>({rows:t.rows.length}))});
 const png=await p.export({slide:s,format:'png',scale:1});await fs.writeFile(build+'/source-renders/slide-'+String(i+1).padStart(2,'0')+'.png',new Uint8Array(await png.arrayBuffer()));
}
await fs.writeFile(build+'/source-summary.json',JSON.stringify(summary,null,2));console.log('Imported and rendered',p.slides.items.length,'slides');
