import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {PresentationFile,FileBlob} from '@oai/artifact-tool';

const build=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(build,'../..');
const source='C:/Users/Admin/Downloads/Nhom19_DeTai13.pptx';
const skill='C:/Users/Admin/.codex/plugins/cache/openai-primary-runtime/presentations/26.1123.11515/skills/presentations';
const {FontLibrary}=createRequire(import.meta.resolve('@oai/artifact-tool'))('skia-canvas');
for(const family of ['Calibri','Cambria','Courier New'])if(!FontLibrary.has(family))throw Error('Missing font '+family);
const p=await PresentationFile.importPptx(await FileBlob.load(source));
const ss=p.slides.items;
function set(n,index,text){const s=ss[n-1].shapes.items[index];if(!s)throw Error(`Missing ${n}:${index}`);s.text=text;return s;}
function title(n,kicker,text){set(n,0,kicker);set(n,1,text);}
function table(n,values){const t=ss[n-1].tables.items[0];if(t.rows.length!==values.length)throw Error(`Rows ${n}: ${t.rows.length} != ${values.length}`);values.forEach((r,i)=>r.forEach((v,j)=>t.getCell(i,j).value=v));return t;}
function note(n,text,sources){ss[n-1].speakerNotes.text=text+'\n\nNguồn nội dung: '+sources.map(x=>path.join(root,x)).join('; ')+'.\nThiết kế tham chiếu: '+source+'.';}
async function replaceImage(n,index,file){await ss[n-1].images.items[index].replace({blob:new Uint8Array(await fs.readFile(path.join(build,'assets',file))),contentType:'image/png',fit:'contain'});}
function addText(n,text,frame,size=20,color='#741426',bold=false){return ss[n-1].shapes.add({name:'NoiseWatch editable label',geometry:'textbox',position:frame,fill:'none',line:{fill:'none'},text:{text,style:{fontFamily:'Calibri',fontSize:size,color,bold,alignment:'center',verticalAlignment:'middle',insets:0}}});}

// Update shared footer text while retaining the imported layouts and masters.
for(const owner of [...(p.masters?.items??[]),...(p.layouts?.items??[])]){
 for(const s of owner.shapes.items)if(/Nhóm 19|bãi đỗ xe|nhom19/i.test(String(s.text)))s.text='NoiseWatch  •  Hệ thống giám sát và cảnh báo tiếng ồn';
}
for(const [i,s]of ss.entries())for(const x of s.shapes.items){
 if(x.name==='Slide Number Placeholder 0')x.text=String(i+1);
}

// 01: Cover. Reuse the template's native three-state diagram.
{
 set(1,0,'ĐỒ ÁN MÔN HỌC INTERNET OF THINGS');
 set(1,1,'Hệ thống giám sát\nvà cảnh báo\ntiếng ồn');
 set(1,2,'NoiseWatch theo kiến trúc IoT 4 tầng');
 set(1,4,'Nhóm thực hiện: …\nThành viên / MSSV: …\nGiảng viên hướng dẫn: …');
 set(1,6,'NOISEWATCH');set(1,7,'MIC LAPTOP');
 const s=ss[0],sh=s.shapes.items.slice();
 sh[8].fill='#2C8A59';sh[10].fill='#D39A13';sh[13].fill='#9E1B35';
 set(1,9,'DƯỚI MỐC');set(1,11,'ĐẾM 5s');set(1,12,'ĐẠT MỐC');set(1,14,'CẢNH BÁO');
 set(1,18,'Đạt / vượt ngưỡng liên tục đủ 5 giây');
 for(const x of [...s.images.items])x.delete();
 sh[16].delete();sh[17].delete();
 addText(1,'MỨC ÂM THANH\nTỪ MICRO LAPTOP',{left:780,top:443,width:375,height:68},26,'#741426',true);
 addText(1,'< ngưỡng',{left:772,top:230,width:105,height:57},22,'#FFFFFF',true);
 addText(1,'≥ ngưỡng',{left:1061,top:230,width:105,height:57},22,'#FFFFFF',true);
 note(1,'NoiseWatch gồm bốn trạm Wokwi N01 đến N04 và một chế độ thu âm trực tiếp bằng mic laptop. Phần IoT kết nối ESP32 với MQTT, middleware Node.js và dashboard. Phần mic xử lý ngay trong trình duyệt, cảnh báo khi mức RMS đạt hoặc vượt ngưỡng liên tục đủ năm giây. Dữ liệu mic dùng dBFS, còn Wokwi dùng dB mô phỏng. Thời lượng trình bày dự kiến 10–15 phút.', ['README.md','WEB-MODES.md','website/mic-core.js']);
}
// 02: Team slide, leaving identity fields editable until supplied.
title(2,'GIỚI THIỆU','Thành viên thực hiện');
set(2,4,'Thành viên 01');set(2,5,'Họ tên / MSSV: …');
set(2,8,'Thành viên 02');set(2,9,'Họ tên / MSSV: …');
set(2,12,'Thành viên 03');set(2,13,'Họ tên / MSSV: …');
note(2,'Nhóm giới thiệu thành viên và phần việc phụ trách: thiết bị ESP32, middleware MQTT, giao diện web và kiểm thử. Điền tên, mã số sinh viên và phân công thực tế vào các trường trên slide trước khi trình bày.', ['README.md']);

// 03: Context.
title(3,'MỞ ĐẦU','Bối cảnh và đặt vấn đề');
set(3,2,'Nhu cầu giám sát tiếng ồn');
set(3,5,'Số đo tức thời khó thể hiện một đợt tiếng ồn kéo dài. Cảnh báo cần xét cả mức và thời gian.');
set(3,8,'Nhiều vị trí cần dữ liệu riêng để người dùng biết đúng nơi phát sinh cảnh báo.');
set(3,11,'Lịch sử và thời điểm phục hồi giúp đối chiếu sự cố sau khi mức ồn giảm.');
set(3,12,'Yêu cầu khi xây dựng mô hình');
set(3,15,'Dữ liệu, lệnh điều khiển và phản hồi phải gắn đúng trạm N01–N04, kể cả khi đổi trạm trên web.');
set(3,18,'Tách dữ liệu mô phỏng Wokwi với âm thanh mic laptop. Mỗi nguồn có đơn vị và quy tắc riêng.');
await replaceImage(3,0,'image31.png');await replaceImage(3,1,'image9.png');
note(3,'Một xung âm thanh ngắn và tiếng ồn duy trì lâu cần cách xử lý khác nhau. Đồ án kết hợp mức tín hiệu với khoảng thời gian liên tục để quyết định cảnh báo. Bốn trạm có trạng thái độc lập. Khi bổ sung mic laptop, hệ thống phải giữ rõ nguồn và đơn vị đo để dữ liệu âm thanh trực tiếp không bị hiểu nhầm thành mức áp suất âm đã hiệu chuẩn.', ['middleware/engine.cjs','middleware/fleet.cjs','website/mic-core.js']);

// 04: Goals.
title(4,'MỞ ĐẦU','Mục tiêu và phạm vi đề tài');
set(4,4,'Cảnh báo tại trạm');set(4,5,'ESP32 đọc input mô phỏng, phân mức xanh / vàng / đỏ và điều khiển LED, OLED, còi.');
set(4,8,'Theo dõi bốn trạm');set(4,9,'N01–N04 có số đo, lịch sử, lệnh và ACK riêng. Dashboard cho phép chọn trạm trực tiếp.');
set(4,12,'Thu âm bằng mic laptop');set(4,13,'Xử lý RMS dBFS trong trình duyệt. Đạt / vượt ngưỡng liên tục 5 giây sẽ báo đỏ và phát bíp.');
set(4,16,'Điều khiển và lưu minh chứng');set(4,17,'Gửi lệnh MQTT có mã ID, theo dõi ACK, lưu sự cố và xuất CSV để đối chiếu.');
note(4,'Phạm vi hiện tại gồm mô phỏng thiết bị trên Wokwi và phần thu âm trực tiếp bằng laptop. Lệnh điều khiển ESP32 có ACK để biết thiết bị đã áp dụng hay chưa. Chế độ mic chỉ phát cảnh báo trong trình duyệt. Đồ án chưa có cảm biến đo dBA trên ESP32 và chưa đánh giá độ chính xác âm học bằng thiết bị chuẩn.', ['src/main.cpp','middleware/commands.cjs','website/mic.js']);

// 05: Four-layer architecture.
title(5,'KIẾN TRÚC','Kiến trúc IoT 4 tầng tổng thể');
set(5,5,'Thiết bị và chấp hành');set(5,6,'4 ESP32 trên Wokwi\nBiến trở / input web\nLED xanh, vàng, đỏ\nOLED và buzzer');
set(5,11,'Mạng và kết nối');set(5,12,'Wi-Fi và MQTT\nBroker HiveMQ\nTopic riêng theo trạm\nData, command và ACK');
set(5,17,'Xử lý trung gian\nNode.js');set(5,18,'Phân mức theo thời gian\nChạy 2 luật sự cố\nTheo dõi offline / ACK\nLưu JSONL và JSON');
set(5,23,'Ứng dụng Web');set(5,24,'Chọn N01–N04\nBiểu đồ và lịch sử\nĐiều khiển thiết bị\nMic laptop xử lý cục bộ');
note(5,'Bốn tầng gồm thiết bị ESP32, mạng MQTT, xử lý Node.js và ứng dụng web. Mỗi ESP32 gửi telemetry hai giây một lần khi có mạng. Middleware quản lý một engine cho từng trạm và lưu dữ liệu xuống file. Telegram là kênh thông báo tùy cấu hình. Mic laptop là nhánh độc lập trong tầng ứng dụng, không gửi âm thanh vào MQTT hay điều khiển còi ESP32.', ['src/main.cpp','middleware/server.cjs','middleware/fleet.cjs','website/mic.js']);

// 06: Uplink and downlink.
title(6,'KIẾN TRÚC','Luồng dữ liệu hai chiều');
set(6,2,'Chiều lên từ thiết bị tới ứng dụng');
set(6,5,'Biến trở hoặc input web');set(6,9,'ESP32 lấy mẫu và phân mức');set(6,13,'MQTT theo trạm');set(6,17,'Node.js xử lý và lưu');set(6,21,'Dashboard hiển thị');
set(6,22,'Chiều xuống từ ứng dụng tới thiết bị');
set(6,25,'Người dùng chọn trạm và lệnh');set(6,29,'Node.js tạo mã lệnh');set(6,33,'MQTT gửi command');set(6,37,'ESP32 kiểm tra và áp dụng');set(6,41,'ACK khớp ID và trạm');
await replaceImage(6,0,'image9.png');await replaceImage(6,5,'image16.png');await replaceImage(6,6,'image15.png');await replaceImage(6,9,'image20.png');
note(6,'Chiều lên mang số đo và trạng thái thiết bị. Chiều xuống bắt đầu từ trạm đang chọn trên dashboard. Middleware tạo ID, chuyển lệnh đến topic của trạm và chờ ACK. Firmware kiểm tra node, action và giá trị trước khi áp dụng. ID hỗ trợ đối chiếu và chống thực thi lặp, nhưng chưa thay thế cơ chế xác thực người dùng.', ['src/main.cpp','middleware/commands.cjs','website/station.js']);

// 07: BOM, native table replacing the unrelated parking circuit image.
title(7,'TẦNG 1  PHẦN CỨNG','Linh kiện và BOM mô phỏng Wokwi');
{
 const s=ss[6];
 // Component icons use the reference's burgundy ink on the white background.
 await replaceImage(7,4,'image24.png');await replaceImage(7,5,'image27.png');await replaceImage(7,6,'image22.png');
 s.images.items[0].delete();
 const values=[['Linh kiện cho 01 trạm','SL'],['ESP32 DevKit C V4','1'],['Biến trở mô phỏng','1'],['OLED SSD1306 128 × 64','1'],['LED xanh / vàng / đỏ','3'],['Buzzer Wokwi','1'],['Dây nối, chung GND','1 bộ']];
 const t=s.tables.add({rows:7,columns:2,left:78,top:211,width:590,height:407,columnWidths:[467,123],values});
 t.borders.assign({fill:'#E8CDD3',width:1,style:'solid'});
 for(let r=0;r<7;r++)for(let c=0;c<2;c++){
  const cell=t.getCell(r,c);cell.fill=r===0?'#9E1B35':r%2?'#FFFFFF':'#F5EDF0';
  cell.text.style={fontFamily:'Calibri',fontSize:20,color:r===0?'#FFFFFF':'#333333',bold:r===0};
 }
}
set(7,3,'ESP32 DevKit C V4 kết nối Wi-Fi');set(7,4,'Biến trở giả lập mức ồn tại GPIO33');set(7,5,'3 LED xanh, vàng, đỏ hiển thị mức');set(7,6,'Buzzer phát nhịp cảnh báo tại GPIO25');set(7,7,'OLED I²C hiển thị số đo và trạng thái');set(7,8,'Bốn trạm dùng cùng cấu hình phần cứng');
set(7,10,'Phạm vi BOM\nDanh mục theo diagram.json, không có giá. Bốn trạm nhân số lượng với 4. Khi lắp thật cần chọn micro, nguồn và mạch tải phù hợp.');
note(7,'BOM này phản ánh đúng cấu hình mô phỏng, với một ESP32, một biến trở, một OLED, ba LED và một buzzer cho mỗi trạm. Số lượng cho bốn trạm gấp bốn lần từng dòng. Mô phỏng chưa xác nhận thiết kế điện thực. Khi làm phần cứng cần bổ sung điện trở hạn dòng LED, kiểm tra nguồn và mạch điều khiển tải, đồng thời lựa chọn cảm biến âm thanh.', ['diagram.json','src/main.cpp','ho-so/03-BOM-WIRING.txt']);

// 08: Wiring.
title(8,'TẦNG 1  PHẦN CỨNG','Bảng nối dây và định danh trạm');
table(8,[['Linh kiện','Chân / tín hiệu','ESP32','Nguồn','Vai trò'],['Biến trở','SIG','GPIO33','3V3, GND','ADC giả lập 30–110 dB*'],['OLED SSD1306','SDA / SCL','GPIO21 / 22','3V3, GND','I²C, địa chỉ 0x3C'],['LED xanh','Anode / cathode','GPIO27 / GND','Logic 3,3 V','Vùng xanh'],['LED vàng','Anode / cathode','GPIO14 / GND','Logic 3,3 V','Vùng gần mốc'],['LED đỏ','Anode / cathode','GPIO26 / GND','Logic 3,3 V','Vùng vượt mốc'],['Buzzer Wokwi','2 / 1','GPIO25 / GND','Tone GPIO','Cảnh báo âm thanh']]);
note(8,'Các trạm N01 đến N04 dùng cùng nối dây nhưng khác AIR_NODE_ID. Không chạy hai thiết bị cùng một ID trong cùng nhóm MQTT. OLED dùng bus I²C ở GPIO21 và GPIO22. Bảng phản ánh dây nối Wokwi, còn bản vật lý cần thiết kế mạch bảo vệ và tải theo thông số linh kiện. Ngưỡng xanh là dưới L trừ 5, vàng từ L trừ 5 đến L, đỏ lớn hơn L.', ['diagram.json','src/main.cpp']);

// 09: Firmware.
title(9,'TẦNG 1  FIRMWARE','Kiến trúc phần mềm trên ESP32');
set(9,4,'Đọc đầu vào');set(9,5,'Mỗi giây đọc trung bình 12 mẫu ADC. Có thể chuyển sang input web để thử các mức ồn.');
set(9,8,'Điều khiển đầu ra');set(9,9,'Phân mức xanh / vàng / đỏ. Còi chạy theo nhịp, hỗ trợ mute 60 giây theo đồng hồ ESP32.');
set(9,12,'Hiển thị và xác nhận');set(9,13,'OLED thể hiện số đo, mốc và nguồn input. ACK trả trạng thái sau khi áp dụng lệnh.');
set(9,16,'Mạng và MQTT');set(9,17,'Gửi telemetry mỗi 2 giây, thử kết nối lại có giới hạn thời gian và tiếp tục xử lý tại chỗ.');
set(9,18,'Vòng lặp phối hợp theo millis()\nĐọc mẫu, cập nhật, mạng và gửi dữ liệu');
await replaceImage(9,0,'image13.png');await replaceImage(9,1,'image9.png');
note(9,'Firmware tổ chức các hàm đọc input, xuất tín hiệu, hiển thị và mạng trong loop. Lịch chạy dựa trên millis, không khai báo hai tác vụ FreeRTOS trên hai nhân riêng. Thử kết nối có giới hạn thời gian nhưng vẫn có thể tạo trễ ngắn. Khi lệnh điều khiển từ middleware hết hiệu lực sau hai mươi giây, ESP32 trở về quy tắc cục bộ. Mute chỉ ảnh hưởng còi.', ['src/main.cpp']);

// 10: Filtering and units.
title(10,'TẦNG 1  XỬ LÝ TÍN HIỆU','Lấy mẫu, lọc và giới hạn phép đo');
set(10,2,'12 mẫu');set(10,3,'Trung bình ADC trong một lần đọc');set(10,4,'1 giây');set(10,5,'Chu kỳ đọc input của ESP32');set(10,6,'2 giây');set(10,7,'Chu kỳ gửi telemetry khi có mạng');
set(10,10,'Mức mô phỏng Wokwi');set(10,11,'Ánh xạ ADC sang 30–110 dB*. Mốc 68 ban ngày và 58 ban đêm là cấu hình tham chiếu của đồ án.');
set(10,14,'Mức tín hiệu mic laptop');set(10,15,'RMS từ PCM, loại thành phần DC rồi tính dBFS. Giá trị phụ thuộc micro và gain, cần hiệu chuẩn để suy ra dBA.');
note(10,'Trung bình mười hai lần ADC giúp input mô phỏng ổn định hơn, nhưng không biến biến trở thành thiết bị đo âm thanh. Mốc ngày áp dụng từ sáu đến hai mươi hai giờ, mốc đêm cho khoảng còn lại theo giờ Việt Nam. Mic laptop tính RMS sau khi trừ giá trị trung bình rồi lấy 20 log10 RMS. Hai thang đo có ý nghĩa khác nhau, vì vậy phần mic có ngưỡng dBFS riêng.', ['src/main.cpp','middleware/engine.cjs','website/mic-core.js']);

// 11: Real microphone branch, reusing source concurrency layout.
title(11,'THỰC TẾ  MIC LAPTOP','Thu âm và xử lý trong trình duyệt');
set(11,4,'Đầu vào âm thanh trực tiếp');set(11,5,'Người dùng bấm Bật mic và cấp quyền\nMột micro thu tại vị trí laptop\nN01–N04 là nhãn cho từng phiên\nĐổi trạm sẽ dừng thu');
set(11,7,'Hai bước xử lý của chế độ Mic');
set(11,10,'Thu mẫu và tính mức');set(11,11,'getUserMedia và Web Audio\nĐọc cửa sổ 8.192 mẫu PCM\nCập nhật khoảng 100 ms\nLoại DC, tính RMS dBFS');
set(11,14,'Đếm thời gian vượt mốc');set(11,15,'So sánh với ngưỡng đã đặt\nGiữ liên tục ít nhất 5 giây\nDưới mốc thì đếm lại\nBáo đỏ và phát bíp một đợt');
await replaceImage(11,1,'image13.png');await replaceImage(11,2,'image39.png');
note(11,'Đây là phần thực tế thu tín hiệu từ microphone của máy khi người dùng cho phép. AudioContext nối media stream vào analyser, đọc cửa sổ tám nghìn một trăm chín mươi hai mẫu mỗi khoảng một trăm mili giây. Bộ đếm chỉ tăng khi mức đạt hoặc vượt ngưỡng liên tục. Trình duyệt không lưu bản ghi tiếng nói và không tải âm thanh lên server. Một mic không đại diện cho bốn vị trí đo đồng thời.', ['website/mic-core.js','website/mic.js','website/mic.html']);

// 12: MQTT channel design, actual QoS and timing.
title(12,'TẦNG 2  MQTT','Thiết kế kênh dữ liệu theo từng trạm');
table(12,[['Kênh / thao tác','Hướng','Giữ bản tin','Khi nào gửi'],['data','ESP32 gửi lên','Không','Định kỳ mỗi 2 giây'],['set_noise','Web gửi xuống','Không','Người dùng chỉnh mức mô phỏng'],['use_sensor','Web gửi xuống','Không','Quay lại biến trở'],['set_alert','Middleware gửi xuống','Không','Đồng bộ mức và mốc'],['mute','Web gửi xuống','Không','Tạm tắt còi 60 giây'],['unmute','Web gửi xuống','Không','Cho phép còi trở lại'],['ack','ESP32 gửi lên','Không','Sau kiểm tra / thực thi lệnh'],['Offline','Middleware suy ra','Không áp dụng','Quá 30 giây không có mẫu']]);
set(12,4,'Tách theo trạm\nMỗi N01–N04 có data, command và ack riêng\n \nQoS hiện tại\nTruyền nhận bằng QoS 0\n \nTheo dõi lệnh\nID và ACK xác nhận kết quả, quá 10 giây sẽ báo timeout');
note(12,'Các dòng set_noise, use_sensor, set_alert, mute và unmute là giá trị action cùng đi qua topic command, không phải năm topic riêng. Telemetry không retained. Hệ thống hiện dùng QoS không, nên không cam kết giao nhận ít nhất một lần. Middleware suy ra offline từ thời điểm nhận mẫu cuối, không dựa vào một topic Last Will. ACK hỗ trợ phát hiện lệnh đã áp dụng và lệnh quá hạn.', ['src/main.cpp','middleware/server.cjs','middleware/commands.cjs','middleware/engine.cjs']);

// 13: JSON payloads, illustrative examples using the real schema.
title(13,'TẦNG 2  MQTT','MQTT Topics và cấu trúc gói tin');
set(13,2,'Gốc: iot/<group>/airnoise/<node>     Định dạng JSON UTF-8     Ví dụ minh họa theo schema');
table(13,[['Topic sau gốc','Hướng / action','Giữ bản tin','Payload JSON minh họa'],['/data','ESP32 gửi lên','Không','{"node":"N01","noise":75,"timestamp":12000,"simulated":true}'],['/command','set_noise','Không','{"id":"cmd-01","node":"N01","action":"set_noise","noise":75}'],['/command','use_sensor','Không','{"id":"cmd-02","node":"N01","action":"use_sensor"}'],['/command','set_alert','Không','{"id":"cmd-03","node":"N01","action":"set_alert","level":2,"limit":68}'],['/command','mute','Không','{"id":"cmd-04","node":"N01","action":"mute","seconds":60}'],['/command','unmute','Không','{"id":"cmd-05","node":"N01","action":"unmute"}'],['/ack','ESP32 gửi lên','Không','{"node":"N01","id":"cmd-04","status":"applied","muted":true}'],['Kênh real riêng','Thiết bị thật','Không','iot/<group>/airnoise-real/N01/data\nChờ firmware và cảm biến thật, tách với Wokwi và mic']]);
note(13,'Payload trên slide là ví dụ rút gọn theo schema hiện có, không phải ảnh chụp mạng. Telemetry thực tế còn có muted, appliedLevel, noiseLimit, controlSource, timeSynced và inputSource. Các lệnh dùng ID và node để đối chiếu. Trang real có namespace riêng và không tự tạo số đo khi chưa có thiết bị. Chế độ mic laptop không publish các topic này.', ['src/main.cpp','middleware/server.cjs','middleware/real-runtime.cjs']);

// 14: Reliability without inventing auth or event buffering.
title(14,'TẦNG 2  ĐỘ TIN CẬY','Theo dõi lệnh và xử lý kết nối');
set(14,4,'Lệnh có ID và ACK');set(14,5,'Middleware tạo ID cho từng lệnh, ghép ACK theo trạm và ID. Sau 10 giây chưa có ACK, giao diện hiển thị timeout.');
set(14,8,'Kiểm tra và chống lặp');set(14,9,'ESP32 kiểm tra node, action, kiểu và khoảng giá trị. Bộ nhớ giữ 12 ID gần nhất để trả lại ACK cho lệnh lặp.');
set(14,12,'Giới hạn triển khai hiện tại');set(14,13,'MQTT QoS 0, broker công cộng. Cần bổ sung TLS, tài khoản, ACL và xác thực web trước khi triển khai rộng.');
note(14,'ID và ACK làm rõ trạng thái lệnh nhưng không tạo ra xác thực bảo mật. Mỗi firmware nhớ mười hai ID gần nhất. Lệnh có node khác sẽ bị bỏ qua, giá trị sai bị từ chối. Kết nối hiện tại đến broker HiveMQ công cộng qua cổng 1883. Chưa có TLS, ACL hoặc đăng nhập web. Telemetry không có bộ đệm gửi bù sự kiện trên ESP32.', ['src/main.cpp','middleware/commands.cjs','middleware/server.cjs']);

// 15: Middleware processing branches, retaining native flow diagram.
title(15,'TẦNG 3  MIDDLEWARE','Các nhánh xử lý trên Node.js');
set(15,4,'Nhận dữ liệu');set(15,5,'Kiểm tra schema, node và nguồn');set(15,8,'Phân mức');set(15,9,'Chọn mốc theo giờ, tách trạm');set(15,12,'Quản lý sự cố');set(15,13,'Mở, phục hồi và lưu lịch sử');set(15,16,'Theo dõi kết nối');set(15,17,'Cập nhật online / offline');set(15,20,'Lệnh và ACK');set(15,21,'Gửi lệnh, ghép ACK, timeout');
set(15,22,'ESP32\nMQTT');set(15,24,'Node.js');set(15,26,'Dashboard');set(15,27,'JSONL / JSON');set(15,28,'Mỗi trạm có engine riêng. Mic laptop xử lý cục bộ trong trình duyệt.');
note(15,'Middleware nhận telemetry rồi kiểm tra dữ liệu trước khi đưa vào engine của trạm. Engine phân mức, cập nhật sự cố và trạng thái kết nối. Lớp lưu trữ ghi mẫu, sự kiện, sự cố và snapshot. Dashboard đọc API để hiển thị. Lớp lệnh quản lý pending và ACK. Telegram có hàng đợi riêng khi người dùng cấu hình. Project dùng Node.js, không dùng Node-RED.', ['middleware/server.cjs','middleware/fleet.cjs','middleware/engine.cjs','middleware/incident-store.cjs','middleware/commands.cjs']);

// 16: Existing 15-second IoT rules, independent from mic's 5 seconds.
title(16,'TẦNG 3  LUẬT TỰ ĐỘNG','Hai luật quản lý sự cố IoT');
set(16,3,'LUẬT 1');set(16,4,'Mở sự cố khi đỏ kéo dài');set(16,5,'Mức mô phỏng lớn hơn mốc hiện hành\nDuy trì liên tục ít nhất 15 giây\nTạo sự cố riêng cho trạm, lưu đỉnh\nGửi Telegram nếu đã cấu hình');
set(16,7,'LUẬT 2');set(16,8,'Phục hồi khi xanh ổn định');set(16,9,'Mức mô phỏng xuống dưới mốc trừ 5\nDuy trì vùng xanh ít nhất 15 giây\nĐóng sự cố, lưu thời điểm phục hồi\nGhi gián đoạn nếu mất dữ liệu');
note(16,'Hai luật trên áp dụng cho engine của luồng IoT. Một mẫu đỏ chưa mở sự cố ngay, dù đầu ra tại ESP32 có thể đổi mức ngay theo mẫu. Sau khi mở sự cố, hệ thống cần xanh ổn định mười lăm giây để phục hồi. Vàng không đủ điều kiện phục hồi. Mic laptop có bộ đếm năm giây riêng, không thay đổi hai luật này.', ['middleware/engine.cjs','middleware/fleet.cjs','middleware/telegram.cjs']);

// 17: Failure cases.
title(17,'TẦNG 3  BẤT THƯỜNG','Kịch bản bất thường và lưu trữ');
set(17,4,'Thiết bị mất tín hiệu');set(17,5,'Quá 30 giây không nhận mẫu mới, middleware báo offline. Không suy diễn dữ liệu trong khoảng mất kết nối.');
set(17,8,'Khởi động lại dịch vụ');set(17,9,'Khôi phục snapshot và lịch sử. Trạm chờ mẫu mới, sự cố có khoảng trống được đánh dấu gián đoạn.');
set(17,12,'Lệnh không có phản hồi');set(17,13,'Sau 10 giây chưa có ACK đúng ID và trạm, lệnh báo timeout để người dùng kiểm tra lại thiết bị.');
set(17,16,'Dữ liệu và hàng đợi thông báo');set(17,17,'Lưu JSONL / JSON. Tách file outbox hỏng để server vẫn khởi động, giữ lịch sử và xử lý gửi lại.');
note(17,'Offline dựa trên thời điểm mẫu cuối thay vì giả định mất điện là có thông báo tức thì. Khi restart, server phục hồi lịch sử nhưng chưa coi trạm online cho đến khi có mẫu mới. Outbox Telegram lỗi được cách ly trong file corrupt để không làm hỏng toàn bộ khởi động. Kênh real đọc lại tối đa ba trăm sự kiện gần nhất và không phát lại các thông báo cũ.', ['middleware/engine.cjs','middleware/real-runtime.cjs','middleware/telegram.cjs','tests/telegram.test.cjs']);

// 18: Actual product screenshot, visibly disclosed as a UI test fixture.
title(18,'TẦNG 4  ỨNG DỤNG','Giao diện Web Dashboard');
await replaceImage(18,0,'dashboard-crop.png');
await replaceImage(18,2,'image13.png');await replaceImage(18,4,'image9.png');
set(18,3,'Chọn trạm N01–N04');set(18,4,'Dropdown và bốn nút trạm, giữ lựa chọn khi đổi chế độ.');
set(18,6,'Số đo và kết nối');set(18,7,'Mức ồn, mốc tham chiếu, nguồn input và trạng thái thiết bị.');
set(18,9,'Biểu đồ và lịch sử');set(18,10,'Diễn biến, sự cố, CSV và phiếu in theo trạm.');
set(18,12,'Lệnh điều khiển');set(18,13,'Đặt mức mô phỏng, mute 60 giây và theo dõi ACK.');
addText(18,'Ảnh giao diện từ kiểm thử với thiết bị phần mềm, không phải số đo vật lý',{left:60,top:620,width:728,height:28},15,'#666666');
note(18,'Ảnh là giao diện thật của project trong đợt kiểm thử Chrome, dữ liệu đến từ thiết bị phần mềm dùng cho kiểm thử, không phải một phép đo vật lý. Dropdown và bốn thẻ trạm đều có thể chọn N01 đến N04. Khi chuyển trang, URL giữ ID trạm. Dashboard còn có biểu đồ, sự cố, tải CSV, phiếu in và trạng thái ACK ở bên dưới vùng ảnh.', ['website/station.html','website/station-picker.js','website/station.js','output/browser-review/wokwi-desktop.png','data/verification/browser-review.json']);

// 19: Mic demonstration with the reference's editable controls layout.
title(19,'TẦNG 4  MIC LAPTOP','Ngưỡng mic và cảnh báo sau 5 giây');
set(19,3,'Mức tín hiệu và bộ đếm');set(19,5,'RMS dBFS');set(19,6,'Ngưỡng mặc định −25 dBFS\nCó thể chỉnh từ −90 đến 0');set(19,8,'Đếm liên tục 5 giây');set(19,9,'Dưới mốc, đổi ngưỡng hoặc gián đoạn\nthì tính lại từ đầu');
set(19,11,'Thao tác trên trang /mic');set(19,12,'BẬT MIC');set(19,13,'DỪNG MIC');set(19,14,'ÁP NGƯỠNG');set(19,15,'ĐỦ 5 GIÂY: BÁO ĐỎ VÀ PHÁT BÍP');
ss[18].shapes.items[15].fill='#FDE9E9';ss[18].shapes.items[15].line={fill:'#B91C1C',width:1};ss[18].shapes.items[15].text.style={color:'#9E1B35'};
set(19,16,'Bấm Bật mic và cho phép trình duyệt truy cập\nTạo tiếng động vượt ngưỡng đủ 5 giây\nMỗi đợt chỉ phát một cặp tiếng bíp\nDừng thu khi đổi trạm hoặc rời tab\nTải CSV trước khi đóng / tải lại trang');
note(19,'Khi demo, mở localhost:8000/mic, chọn nhãn trạm và bấm Bật mic. Quan sát nền âm thanh rồi đặt ngưỡng cao hơn nền, ví dụ âm thanh nền khoảng âm năm mươi dBFS có thể thử ngưỡng âm bốn mươi. Giữ tiếng động trên ngưỡng đủ năm giây để quan sát banner đỏ và tiếng bíp. Không phát âm thanh gây khó chịu. Dữ liệu chỉ tồn tại trong tab, cần xuất CSV nếu muốn giữ.', ['website/mic.html','website/mic.js','website/mic-core.js']);

// 20: Evidence from the actual synthetic microphone test CSV.
title(20,'MINH CHỨNG','Nhật ký CSV kiểm thử cảnh báo mic');
set(20,2,'Trích mic-N01.csv ngày 27/11/2026, giờ Việt Nam, đầu vào âm thanh tổng hợp');
table(20,[['Thời điểm','Trạm','RMS dBFS','Ngưỡng','Vượt (s)','Báo động'],['21:07:44.887','N01','−66,42','−25','0','Không'],['21:07:47.084','N01','−9,03','−25','0,201','Không'],['21:07:50.294','N01','−9,03','−25','3,411','Không'],['21:07:51.384','N01','−9,04','−25','4,501','Không'],['21:07:51.885','N01','−9,03','−25','5,002','Có'],['21:07:56.982','N01','−63,01','−25','0','Không']]);
set(20,5,'Kết quả quan sát\n4,501 giây chưa báo động. Tới 5,002 giây, cờ cảnh báo bật. Khi mức giảm dưới mốc, bộ đếm về 0.\n\nChrome dùng âm thanh tổng hợp. Chưa kiểm tra micro và loa vật lý của laptop.');
note(20,'Các giá trị lấy trực tiếp từ CSV của đợt kiểm thử mic. Thời gian UTC trong file được cộng bảy giờ để hiển thị giờ Việt Nam. Đầu vào là tệp WAV tổng hợp đi qua getUserMedia và đồ thị Web Audio thật của Chrome. Bằng chứng xác nhận quy tắc phần mềm năm giây, chưa chứng minh độ chính xác micro vật lý hoặc việc nghe loa thực tế. Các dòng được chọn giữ đúng giá trị và thứ tự thời gian.', ['output/mic-review/mic-N01.csv','data/verification/mic-review.json','tools/verify-mic.cjs']);

// 21: Comparison preserves the reference's native three-column table.
title(21,'ĐÁNH GIÁ','So sánh hai chế độ Wokwi và mic laptop');
table(21,[['Tiêu chí','ESP32 Wokwi qua MQTT','Mic laptop trong trình duyệt'],['Nguồn và đơn vị','Biến trở / input web, 30–110 dB* mô phỏng','PCM từ micro, RMS dBFS tương đối'],['Điều kiện cảnh báo','Đỏ 15 giây mở sự cố, xanh 15 giây phục hồi','Đạt / vượt ngưỡng liên tục 5 giây'],['Đầu ra cảnh báo','LED, OLED, còi ESP32 và Telegram tùy cấu hình','Banner đỏ và cặp tiếng bíp trên laptop'],['Phạm vi trạm','4 ESP32 N01–N04 độc lập theo topic','Một mic tại laptop, gắn nhãn từng phiên'],['Lưu trữ / kiểm thử','JSONL / JSON, CSV, 42 kiểm thử tự động đạt','RAM trong tab, CSV, 12 kiểm tra mic đạt']]);
note(21,'Hai chế độ phục vụ hai mục đích bổ sung nhau. Wokwi kiểm chứng đường truyền và điều khiển IoT bốn tầng. Mic laptop thu âm thanh trực tiếp để thử xử lý tín hiệu và cảnh báo năm giây. Bộ kiểm thử tự động có bốn mươi hai trường hợp đạt, kiểm thử giao diện có hai mươi ba kiểm tra đạt, kiểm thử mic có mười hai kiểm tra đạt. Các kết quả Chrome dùng fixture và âm thanh tổng hợp.', ['TEST-REPORT.md','data/verification/browser-review.json','data/verification/mic-review.json','data/verification/release-smoke.json']);

// 22: Conclusion and concrete future work.
title(22,'KẾT LUẬN','Kết quả và hướng phát triển');
set(22,4,'NoiseWatch đã có luồng IoT bốn tầng cho N01–N04, lệnh và ACK theo trạm, lưu sự cố và dashboard. Phần mic laptop xử lý RMS dBFS, cảnh báo sau 5 giây và xuất CSV. Kiểm thử phần mềm đạt, phần đo âm học cần kiểm chứng bằng thiết bị thực.');
set(22,5,'Hướng phát triển');set(22,8,'Cảm biến và hiệu chuẩn');set(22,9,'Bổ sung micro cho ESP32, thử nguồn và mạch tải, hiệu chuẩn với thiết bị đo chuẩn.');set(22,12,'Bảo mật và vận hành');set(22,13,'MQTT TLS, tài khoản và ACL, xác thực web, xoay log và cơ sở dữ liệu khi cần.');
await replaceImage(22,1,'image13.png');await replaceImage(22,2,'image15.png');
note(22,'Kết quả chính là một hệ thống có thể demo luồng dữ liệu và lệnh hai chiều cho bốn trạm, kèm nhánh mic thực tế trong trình duyệt. Kiểm thử hiện tại xác nhận hành vi phần mềm trong phạm vi đã nêu. Giai đoạn tiếp theo cần đo bằng micro vật lý, nghe loa trực tiếp và hiệu chuẩn trước khi đánh giá mức tiếng ồn theo dBA. Bảo mật kết nối, đăng nhập và quản lý dung lượng log là các việc cần làm khi triển khai rộng.', ['README.md','TEST-REPORT.md','WEB-MODES.md']);

// 23: Closing.
set(23,0,'NOISEWATCH  •  ĐỒ ÁN INTERNET OF THINGS');set(23,1,'Cảm ơn thầy cô\nvà các bạn\nđã theo dõi');set(23,2,'Nhóm sẵn sàng trao đổi và trình diễn hệ thống');set(23,4,'Bốn trạm IoT N01–N04\nMic laptop cảnh báo sau 5 giây\nNhóm thực hiện: …');set(23,7,'Hỏi và đáp');
note(23,'Phần hỏi đáp có thể tập trung vào sự khác nhau giữa dB mô phỏng và dBFS, lý do tách luật mười lăm giây với luật mic năm giây, cách cách ly bốn trạm, xử lý mất mạng và hướng hiệu chuẩn. Có thể mở dashboard hoặc trang mic để minh họa trực tiếp.', ['README.md','WEB-MODES.md']);

// Render every slide for individual inspection before finalization.
const renderDir=path.join(build,'renders-v2');await fs.mkdir(renderDir,{recursive:true});
for(const [i,s]of ss.entries()){
 const blob=await p.export({slide:s,format:'png',scale:1});await fs.writeFile(path.join(renderDir,`slide-${String(i+1).padStart(2,'0')}.png`),new Uint8Array(await blob.arrayBuffer()));
 console.log('Rendered',i+1);
}
const candidatePath=path.join(build,'noisewatch-23-draft-v2.pptx');
await(await PresentationFile.exportPptx(p)).save(candidatePath);
await fs.writeFile(path.join(build,'authored-proto-v2.json'),JSON.stringify(p.toProto(),null,2));
const {finalizePresentation}=await import(pathToFileURL(path.join(skill,'container_tools/artifact_tool_utils.mjs')).href);
const tables=[7,8,12,13,20,21],finalPath=path.join(root,'output/presentation/NoiseWatch-23-slide-Theo-mau-Nhom19.pptx');
await fs.mkdir(path.dirname(finalPath),{recursive:true});
const result=await finalizePresentation({workspaceDir:root,candidatePath,finalPath,
 pythonExecutable:'C:/Users/Admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe',
 integrityValidatorPath:path.join(skill,'container_tools/inspect_presentation_package_integrity.py'),layoutValidatorPath:path.join(skill,'container_tools/inspect_presentation_layout_geometry.py'),
 explicitTotalSlideCount:23,requiredNativeTableOwnerSlides:tables,requiredNativeChartOwnerSlides:[],
 layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry','--validate-heading-fit',...tables.flatMap(i=>['--require-native-table-slide',String(i)])],
 fontPolicy:{basis:'reference',families:['Calibri','Cambria','Courier New'],referencePath:source,referenceSha256:createHash('sha256').update(await fs.readFile(source)).digest('hex')},
 verifyArtifactToolImport:true,receiptPath:path.join(build,'validation-v2.json')});
console.log(JSON.stringify(result));
