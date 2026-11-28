import {PresentationFile,FileBlob} from '@oai/artifact-tool';
const p=await PresentationFile.importPptx(await FileBlob.load('C:/Users/Admin/Downloads/Nhom_15_Bao_cao_BOM_khong_gia.pptx'));
console.log('slide funcs',Object.getOwnPropertyNames(Object.getPrototypeOf(p.slides.getItem(0))).filter(x=>/copy|duplicate|move/.test(x)));
for(const i of [0,1,2,3]){
 const s=p.slides.getItem(i);console.log('slide',i,'shapes',s.shapes.items.length,'tables',s.tables.items.length);
 console.log('shapes',s.shapes.items.map(x=>({name:x.name,plain:String(x.text),position:x.position,snapshotKeys:Object.keys(x.toSnapshot())})).slice(0,5));
 if(s.tables.items.length){const t=s.tables.items[0];console.log('table',t.rows.length,t.columns.length,'cell',t.getCell(1,1).value);}
}
const cp=p.slides.getItem(2).copy();const n=p.slides.addCopy(cp);console.log('duplicated',p.slides.items.length,n.id);
