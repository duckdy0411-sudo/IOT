import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {PresentationFile,FileBlob} from '@oai/artifact-tool';
const dir=path.dirname(fileURLToPath(import.meta.url));
const p=await PresentationFile.importPptx(await FileBlob.load('C:/Users/Admin/Downloads/Nhom19_DeTai13.pptx'));
await fs.mkdir(path.join(dir,'reference'),{recursive:true});
for(const [i,s]of p.slides.items.entries()){
 const png=await p.export({slide:s,format:'png',scale:1});await fs.writeFile(path.join(dir,'reference',`slide-${String(i+1).padStart(2,'0')}.png`),new Uint8Array(await png.arrayBuffer()));
}
await fs.writeFile(path.join(dir,'reference-proto.json'),JSON.stringify(p.toProto(),null,2));
const summary=p.slides.items.map((s,i)=>({slide:i+1,shapes:s.shapes.items.map((x,j)=>({index:j,id:x.id,name:x.name,text:String(x.text),frame:x.toSnapshot().frame})),images:s.images.items.map((x,j)=>({index:j,id:x.id,alt:x.alt,frame:x.frame})),tables:s.tables.items.map((x,j)=>({index:j,id:x.id,rows:x.rows.length}))}));
await fs.writeFile(path.join(dir,'reference-summary.json'),JSON.stringify(summary,null,2));
console.log('Imported and rendered',p.slides.items.length,'slides');
