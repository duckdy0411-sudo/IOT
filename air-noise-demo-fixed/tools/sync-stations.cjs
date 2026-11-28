const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),policy=require('../website/noise-policy.js');
let source=fs.readFileSync(path.join(root,'src/main.cpp'),'utf8');
const generated=['// BEGIN GENERATED NOISE POLICY','// QCVN 26:2025/BNNMT demo base references. Generated from website/noise-policy.js.','float configuredLimitForHour(int hour){','  const int band=hour>=6&&hour<18?0:hour>=18&&hour<22?1:2;',...policy.stations.map(s=>{const v=policy.profileFor(s.id).values;return `  if(strcmp(NODE_ID,"${s.id}")==0){const float limits[]={${v.join(',')}};return limits[band];}`;}),'  return 58;','}','bool validReferenceLimit(float value){',...policy.stations.map(s=>`  if(strcmp(NODE_ID,"${s.id}")==0)return ${[...new Set(policy.profileFor(s.id).values)].map(v=>'value=='+v).join('||')};`),'  return false;','}','// END GENERATED NOISE POLICY'].join('\n');
if(!source.includes('// BEGIN GENERATED NOISE POLICY'))throw Error('Missing firmware policy marker');
source=source.replace(/\/\/ BEGIN GENERATED NOISE POLICY[\s\S]*?\/\/ END GENERATED NOISE POLICY/,generated);
fs.writeFileSync(path.join(root,'src/main.cpp'),source);
fs.writeFileSync(path.join(root,'sketch.ino'),source);
for(const id of ['N01','N02','N03','N04']){
 const dir=path.join(root,'4-tram-wokwi',id);fs.mkdirSync(path.join(dir,'src'),{recursive:true});
 fs.writeFileSync(path.join(dir,'src/main.cpp'),source.replace('#define AIR_NODE_ID "N01"',`#define AIR_NODE_ID "${id}"`));
 fs.copyFileSync(path.join(root,'diagram.json'),path.join(dir,'diagram.json'));
 const rootIni=fs.readFileSync(path.join(root,'platformio.ini'),'utf8');
 const common=rootIni.slice(rootIni.indexOf('platform ='),rootIni.indexOf('[env:n01]')).trim();
 fs.writeFileSync(path.join(dir,'platformio.ini'),'[env:esp32dev]\n'+common.replace('monitor_speed = 115200','monitor_speed = 115200\nextra_scripts = post:copy-firmware.py')+'\n');
 fs.writeFileSync(path.join(dir,'wokwi.toml'),'[wokwi]\nversion = 1\nfirmware = "firmware/firmware.bin"\nelf = "firmware/firmware.elf"\n');
 fs.writeFileSync(path.join(dir,'copy-firmware.py'),'Import("env")\nfrom pathlib import Path\nimport shutil\ndef export_firmware(source, target, env):\n    output = Path(env.subst("$PROJECT_DIR")) / "firmware"\n    output.mkdir(exist_ok=True)\n    for suffix in ("bin", "elf"):\n        shutil.copy2(Path(env.subst("$BUILD_DIR")) / (env.subst("${PROGNAME}") + "." + suffix), output / ("firmware." + suffix))\nenv.AddPostAction("$BUILD_DIR/${PROGNAME}.bin", export_firmware)\n');
 fs.writeFileSync(path.join(dir,'README.txt'),`${id}: Open this folder in a separate VS Code window. Build with PlatformIO esp32dev, then Wokwi: Start Simulator. Do not run two copies of the same station. Dashboard uses the shared middleware in the root project.\n`);
 const built=path.join(root,'.pio','build',id.toLowerCase());
 if(fs.existsSync(path.join(built,'firmware.bin'))&&fs.existsSync(path.join(built,'firmware.elf'))){
  const target=path.join(dir,'firmware');fs.mkdirSync(target,{recursive:true});
  for(const file of ['firmware.bin','firmware.elf'])fs.copyFileSync(path.join(built,file),path.join(target,file));
 }
}
console.log('Synced 4 independent station projects and sketch.ino');
