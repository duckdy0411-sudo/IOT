import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {PresentationFile,FileBlob} from '@oai/artifact-tool';
const build=path.dirname(fileURLToPath(import.meta.url));
const source=path.resolve(build,'../../output/presentation/NoiseWatch-23-slide-Theo-mau-Nhom19.pptx');
const p=await PresentationFile.importPptx(await FileBlob.load(source));
if(p.slides.items.length!==23)throw Error('Wrong slide count');
const renderDir=path.join(build,'final-renders');await fs.mkdir(renderDir,{recursive:true});
const checks=[];
for(const [i,s]of p.slides.items.entries()){
 const name=`slide-${String(i+1).padStart(2,'0')}.png`;
 const blob=await p.export({slide:s,format:'png',scale:1});
 const bytes=new Uint8Array(await blob.arrayBuffer());await fs.writeFile(path.join(renderDir,name),bytes);
 const expected=await fs.readFile(path.join(build,'renders-v2',name));
 checks.push({slide:i+1,sameRender:Buffer.from(bytes).equals(expected)});
}
await fs.writeFile(path.join(build,'final-render-review.json'),JSON.stringify({file:source,sha256:createHash('sha256').update(await fs.readFile(source)).digest('hex'),checks},null,2));
console.log(JSON.stringify({slides:p.slides.items.length,identicalRenders:checks.filter(x=>x.sameRender).length,differentSlides:checks.filter(x=>!x.sameRender).map(x=>x.slide)}));
