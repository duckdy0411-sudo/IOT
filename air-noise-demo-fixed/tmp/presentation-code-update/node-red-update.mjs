import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {PresentationFile,FileBlob} from '@oai/artifact-tool';
const root='C:/Users/Admin/Downloads/IOT_DT24/IOT_DT24/air-noise-demo-fixed';
const build=root+'/tmp/presentation-code-update';
const source='C:/Users/Admin/Downloads/NoiseWatch-23-slide-Bam-sat-code.pptx';
const skill='C:/Users/Admin/.codex/plugins/cache/openai-primary-runtime/presentations/26.1123.11515/skills/presentations';
const sourceHash=createHash('sha256').update(await fs.readFile(source)).digest('hex');
await fs.copyFile(source,build+'/before-node-red.pptx');
const p=await PresentationFile.importPptx(await FileBlob.load(source));const ss=p.slides.items;
function set(n,name,text){const s=ss[n-1].shapes.items.find(s=>s.name===name);if(!s)throw Error(name);s.text=text;}
function note(n,text){ss[n-1].speakerNotes.text=text+'\nNguồn: '+root+'/middleware/node-red.cjs; '+root+'/middleware/node-red-runtime.cjs; '+root+'/node-red/flows.json; '+root+'/node-red/nodes/noisewatch.js; '+root+'/tests/node-red-integration.cjs';}
await fs.mkdir(build+'/node-red-source',{recursive:true});
for(const [i,s]of ss.entries()){
const png=await p.export({slide:s,format:'png',scale:1});await fs.writeFile(build+`/node-red-source/slide-${String(i+1).padStart(2,'0')}.png`,new Uint8Array(await png.arrayBuffer()));
for(const sh of s.shapes.items){const t=String(sh.text);if(t.includes('Node.js'))sh.text=t.replaceAll('Node.js','Node-RED');}
s.speakerNotes.text=String(s.speakerNotes.text).replaceAll('Node.js','Node-RED').replaceAll('middleware/server.cjs','middleware/node-red-runtime.cjs');
}
set(1,'text_3','NoiseWatch với Node-RED, Wokwi và mic laptop');
note(1,'Nhóm mô phỏng bốn trạm ESP32 trên Wokwi, dùng Node-RED cho xử lý trung gian và web để hiển thị. Node-RED vẫn chạy trên nền Node.js. Chưa chế tạo bộ đo ESP32 vật lý. Phần mic laptop xử lý PCM trong trình duyệt, độc lập với MQTT.');
set(5,'text_101','Xử lý trung gian\nNode-RED');
set(5,'text_102','Flow MQTT In / Out\nNode NoiseWatch Engine\nTheo dõi offline / ACK\nAPI và lưu JSONL / JSON');
note(5,'Flow thực tế trong node-red/flows.json có MQTT In, Status, custom node noisewatch-engine và MQTT Out. Custom node khởi tạo Fleet/Engine và phục vụ web/API trên cổng 8000. Đây là chuyển runtime sang Node-RED và tái sử dụng module nghiệp vụ JavaScript, chưa tách từng luật thành Function node.');
set(14,'text_246','Kết nối trong Node-RED');
set(14,'text_247','MQTT In / Out dùng chung broker. Status báo trạng thái kết nối cho Engine. ESP32 giữ 12 ID lệnh để tránh thực thi lặp.');
note(14,'Node-RED quản lý kết nối MQTT bằng core MQTT nodes. Node Status theo dõi MQTT In, gửi trạng thái đến Engine để cập nhật broker/subscribed. Không còn mô tả monitorSubscriptions và retry SUBACK riêng của middleware cũ. Engine vẫn ghép ACK theo node/ID, timeout 10 giây. QoS 0 và broker công cộng là giới hạn hiện tại.');
ss[14].shapes.items[1].text='Luồng xử lý trong Node-RED';
set(15,'text_255','MQTT In');set(15,'text_256','Nhận data / ack, tách N01–N04');
set(15,'text_259','NoiseWatch Engine');set(15,'text_260','Chọn ngưỡng, phân mức và xử lý sự cố');
set(15,'text_263','API và lưu dữ liệu');set(15,'text_264','Web cổng 8000, JSONL / JSON và CSV');
set(15,'text_267','Status');set(15,'text_268','Theo dõi kết nối MQTT cho Engine');
set(15,'text_271','MQTT Out');set(15,'text_272','Gửi command có ID về đúng ESP32');
set(15,'flowbox_273','MQTT In');set(15,'flowbox_275','NoiseWatch\nEngine');
set(15,'text_279','Custom node tái sử dụng Fleet/Engine. Editor tại localhost:1880.');
note(15,'Luồng thực tế: MQTT In gửi bản tin UTF-8 đến custom node noisewatch-engine. Runtime lọc retained, kích thước và loại topic, sau đó kiểm tra JSON/node. Fleet quản lý Engine độc lập cho bốn trạm, ghi nhật ký và cung cấp API. Command phát qua output của custom node tới MQTT Out. Status nối vào cùng đầu vào Engine. Custom node sử dụng JavaScript và module hiện có, chưa phải bộ Function node tách rời. Mic laptop tiếp tục xử lý trong browser.');
set(17,'text_296','Khởi động và Deploy');
set(17,'text_297','npm start bật Node-RED. Web cổng 8000, editor cổng 1880. Deploy lại Engine sẽ khôi phục snapshot và chờ mẫu mới.');
note(17,'Khởi động npm start hoặc Khoi-dong-lai-NoiseWatch.vbs. Node-RED editor tại http://localhost:1880 và web tại http://localhost:8000. Không chạy middleware/server.cjs đồng thời. Khi node đóng/redeploy, runtime dừng timer, lưu snapshot và đóng web server. Sau khởi động, mỗi trạm chờ mẫu mới để online. Chạy từng simulator Wokwi riêng.');
set(22,'text_408','Đã chuyển middleware sang Node-RED, giữ lệnh/ACK, ngưỡng theo trạm và nhật ký. 50 kiểm thử nghiệp vụ đạt. Kiểm thử MQTT với bốn thiết bị phần mềm xác nhận CSV và khôi phục sau restart.');
note(22,'Đợt chuyển Node-RED: npm test đạt 50 kiểm thử. tests/node-red-integration.cjs đạt qua broker MQTT với bốn thiết bị phần mềm, xác nhận định tuyến, ACK, topic guard, CSV, lịch sử và khôi phục sau restart. Không suy ra đã thử đồng thời bốn Wokwi hoặc phần cứng thật. Node-RED dùng custom node tái sử dụng nghiệp vụ.');
note(23,'Khi trình diễn: chạy npm start, mở web 8000 và editor Node-RED 1880, chỉ ra flow MQTT In / Status / NoiseWatch Engine / MQTT Out, sau đó Start Wokwi và quan sát số đo, ACK, sự cố. Phân biệt LED phản ứng theo mức, sự cố IoT 15 giây và mic giữ 5 giây. Thành viên: Bùi Đức Duy - 2001230111; Phạm Qui Dân - 2001230096; Huỳnh Minh Đức - 2001230184.');
const renderDir=build+'/node-red-renders';await fs.mkdir(renderDir,{recursive:true});
for(const [i,s]of ss.entries()){const png=await p.export({slide:s,format:'png',scale:1});await fs.writeFile(renderDir+`/slide-${String(i+1).padStart(2,'0')}.png`,new Uint8Array(await png.arrayBuffer()));}
const candidatePath=build+'/node-red-candidate.pptx';await(await PresentationFile.exportPptx(p)).save(candidatePath);
const {finalizePresentation}=await import(pathToFileURL(skill+'/container_tools/artifact_tool_utils.mjs').href);
const tables=[7,8,10,12,13,20,21];
const finalPath=root+'/output/presentation/NoiseWatch-23-slide-Node-RED.pptx';
await finalizePresentation({workspaceDir:root,candidatePath,finalPath,pythonExecutable:'C:/Users/Admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe',integrityValidatorPath:skill+'/container_tools/inspect_presentation_package_integrity.py',layoutValidatorPath:skill+'/container_tools/inspect_presentation_layout_geometry.py',explicitTotalSlideCount:23,requiredNativeTableOwnerSlides:tables,requiredNativeChartOwnerSlides:[],layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry','--validate-heading-fit',...tables.flatMap(n=>['--require-native-table-slide',String(n)])],fontPolicy:{basis:'reference',families:['Calibri','Cambria','Courier New'],referencePath:source,referenceSha256:sourceHash},verifyArtifactToolImport:true,receiptPath:build+'/node-red-validation.json'});
console.log(finalPath);
