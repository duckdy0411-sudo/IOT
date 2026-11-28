import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {PresentationFile,FileBlob} from '@oai/artifact-tool';
const dir=path.dirname(fileURLToPath(import.meta.url));
const p=await PresentationFile.importPptx(await FileBlob.load('C:/Users/Admin/Downloads/Nhom_15_Bao_cao_BOM_khong_gia.pptx'));
await fs.mkdir(path.join(dir,'reference'),{recursive:true});
for(const [i,s]of p.slides.items.entries()){
 const blob=await p.export({slide:s,format:'png',scale:1});await fs.writeFile(path.join(dir,'reference',`slide-${String(i+1).padStart(2,'0')}.png`),new Uint8Array(await blob.arrayBuffer()));
}
const snap=await p.inspect({select:'$.slides[*]',include:['id','index','layout','elements.id','elements.kind','elements.text','elements.position','elements.style','elements.cells']});
await fs.writeFile(path.join(dir,'reference-inspect.json'),JSON.stringify(snap,null,2));
await fs.writeFile(path.join(dir,'reference-proto.json'),JSON.stringify(p.toProto(),null,2));
console.log('Slide collection:',Object.getOwnPropertyNames(Object.getPrototypeOf(p.slides)));
console.log('Master count:',p.masters.items.length,'Layouts:',p.layouts.items.length);
console.log('Imported and rendered',p.slides.items.length,'slides');
