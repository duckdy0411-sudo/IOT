import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {PresentationFile,FileBlob} from '@oai/artifact-tool';
const build=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(build,'../..');
const source=path.join(root,'output/presentation/NoiseWatch-23-slide-Theo-mau-Nhom19.pptx');
const skill='C:/Users/Admin/.codex/plugins/cache/openai-primary-runtime/presentations/26.1123.11515/skills/presentations';
const require=createRequire(import.meta.url),policy=require(path.join(root,'website/noise-policy.js'));
const p=await PresentationFile.importPptx(await FileBlob.load(source)),ss=p.slides.items;
await fs.copyFile(source,path.join(build,'source-before-update.pptx'));
const sourceHash=createHash('sha256').update(await fs.readFile(source)).digest('hex');
function shape(n,name){const s=ss[n-1].shapes.items.find(x=>x.name===name);if(!s)throw Error(`Missing ${n}:${name}`);return s;}
function set(n,name,text){const s=shape(n,name);s.text=text;return s;}
function title(n,kicker,text){ss[n-1].shapes.items[0].text=kicker;ss[n-1].shapes.items[1].text=text;}
function table(n,values){const t=ss[n-1].tables.items[0];if(t.rows.length!==values.length)throw Error('Wrong table rows '+n);values.forEach((row,r)=>row.forEach((v,c)=>t.getCell(r,c).value=v));return t;}
function note(n,text,sources){ss[n-1].speakerNotes.text=text+'\n\nNguồn mã và minh chứng: '+sources.map(s=>s.startsWith('http')?s:path.join(root,s)).join('; ')+'.\nThiết kế giữ từ PowerPoint người dùng cung cấp.';}
async function image(n,index,file){await ss[n-1].images.items[index].replace({blob:new Uint8Array(await fs.readFile(file)),contentType:'image/png',fit:'contain'});}

set(1,'text_3','NoiseWatch mô phỏng IoT và thu âm bằng mic laptop');
set(1,'text_5','Thành viên thực hiện\nBùi Đức Duy · Phạm Qui Dân\nHuỳnh Minh Đức');
note(1,'Nhóm trình bày mô hình NoiseWatch gồm bốn cấu hình trạm ESP32 trên Wokwi, một server Node.js và giao diện web. Bên cạnh luồng IoT có chế độ mic laptop xử lý âm thanh trực tiếp. Đồ án hiện ở giai đoạn mô phỏng, chưa có bộ đo ESP32 vật lý. Khi nói về kết quả cần phân biệt dB* mô phỏng và RMS dBFS. Dự kiến trình bày 10–15 phút.', ['README.md','WEB-MODES.md']);

set(2,'text_26','Bùi Đức Duy');set(2,'text_27','MSSV: 2001230111');
set(2,'text_32','Phạm Qui Dân');set(2,'text_33','MSSV: 2001230096');
set(2,'text_38','Huỳnh Minh Đức');set(2,'text_39','MSSV: 2001230184');
note(2,'Giới thiệu ba thành viên theo thông tin nhóm cung cấp. Phân công thực tế do nhóm tự trình bày, không suy diễn người phụ trách từng phần từ mã nguồn.', ['ho-so/11-GIAI-THICH-MO-HINH-VA-WOKWI.txt']);

set(3,'text_62','Tách dữ liệu Wokwi, demo trình duyệt và mic laptop. Ngưỡng phụ thuộc nguồn ồn, khu vực và giờ.');
note(3,'Đồ án xét cả mức tín hiệu và thời gian liên tục. Mỗi trạm có dữ liệu và trạng thái độc lập. Bốn khu vực đang chọn là tuyến đường, dân cư, trường học và bệnh viện. N01 giả định tiếng ồn giao thông, còn N02–N04 giả định nguồn máy móc thuộc mục 1.3.3.1 của quy chuẩn. Những giả định này quyết định bảng ngưỡng tham chiếu, không thể lấy một mức chung cho mọi nguồn.', ['website/noise-policy.js','middleware/engine.cjs']);

set(4,'text_77','Xử lý RMS dBFS trong trình duyệt. Vượt ngưỡng đủ 5 giây: báo đỏ, bíp 5 giây và nhắc lại sau 1 giây nghỉ.');
note(4,'Mục tiêu gồm điều khiển đầu ra tại trạm Wokwi, theo dõi bốn trạm, ghi nhận lệnh/ACK và nhật ký, cùng phần mic laptop. Luồng Wokwi có rule sự cố 15 giây riêng. Mic laptop giữ 5 giây trước khi cảnh báo, mỗi lượt bíp dài 5 giây. Chưa có phép đo dBA được hiệu chuẩn trên ESP32.', ['src/main.cpp','website/mic.js','website/mic-core.js']);

set(5,'text_109','Chọn N01–N04\nBảng mẫu và nhật ký\nLệnh có ACK\nDemo web và mic laptop');
note(5,'Tầng thiết bị là ESP32, biến trở, OLED, LED và buzzer trên Wokwi. Tầng mạng là Wi-Fi và MQTT qua HiveMQ. Tầng xử lý là middleware Node.js, mỗi trạm có một engine. Tầng ứng dụng có dashboard và các công cụ xuất dữ liệu. Hai chế độ demo trình duyệt và mic hoạt động độc lập với MQTT. Node.js hiện thực xử lý trung gian, project không dùng Node-RED trên đường chính.', ['src/main.cpp','middleware/server.cjs','middleware/fleet.cjs','website/experience.js','website/mic.js']);

note(6,'Chiều lên: biến trở hoặc mức web do ESP32 giữ, firmware đọc/phân mức rồi publish data. Server kiểm tra node, lưu mẫu và xử lý sự cố. Web đọc API mỗi giây. Chiều xuống: người dùng chọn trạm và lệnh, server gắn ID rồi publish command. ESP32 kiểm tra và trả ACK applied/rejected. ACK hỗ trợ đối chiếu thực thi, không phải chứng thực bảo mật.', ['src/main.cpp','middleware/commands.cjs','website/station.js']);

set(7,'text_175','BOM mô phỏng\nDanh mục theo diagram.json, không có giá. Mỗi trạm có cùng mạch, khác ID. Nhóm chưa chế tạo bộ đo ESP32 vật lý.');
note(7,'Wokwi mô phỏng linh kiện và thực thi firmware. Biến trở là nguồn giả lập mức ồn, không phải microphone. BOM mỗi trạm gồm ESP32 DevKit C V4, biến trở, OLED SSD1306, ba LED, buzzer và dây nối. Nếu chế tạo thật cần chọn cảm biến, nguồn, điện trở và mạch tải phù hợp. Không trình bày BOM mô phỏng như bộ đo đã chế tạo và hiệu chuẩn.', ['diagram.json','src/main.cpp']);

note(8,'GPIO33 đọc biến trở ADC. OLED I²C dùng SDA21/SCL22, địa chỉ 0x3C. LED xanh/vàng/đỏ ở GPIO27/14/26, buzzer GPIO25. Bốn project N01–N04 dùng cùng nối dây nhưng mỗi firmware mang ID riêng. Wokwi nạp đường dẫn .bin/.elf trong wokwi.toml, vì vậy sửa nguồn chưa tự thay firmware đang chạy.', ['diagram.json','src/main.cpp','platformio.ini','4-tram-wokwi/N01/wokwi.toml']);

set(9,'text_181','Mỗi giây lấy trung bình 12 mẫu ADC, ánh xạ 30–110 dB*. set_noise đổi sang input web, use_sensor trả về biến trở.');
set(9,'text_196','Gửi mẫu mỗi 2 giây, gửi thêm khi đổi LED hoặc mute. Thử nối lại có giới hạn thời gian, tiếp tục xử lý tại chỗ.');
note(9,'setup() cấu hình GPIO, ADC, OLED, Wi-Fi Wokwi-GUEST, MQTT và NTP UTC+7. loop() phối hợp các hàm dựa trên millis, CPU 80 MHz. Firmware không tách hai tác vụ FreeRTOS trên hai nhân. Telemetry định kỳ hai giây và gửi thêm khi đổi mức LED hoặc mute. Remote set_alert có lease 20 giây, hết hạn trở về lịch ngưỡng cục bộ. Nếu chưa đồng bộ NTP, dùng mốc đêm của trạm.', ['src/main.cpp','tools/sync-stations.cjs']);

// Replace the reference's left metrics with an editable threshold table.
title(10,'CẤU HÌNH NGƯỠNG','Ngưỡng tham chiếu theo từng trạm');
for(const name of ['text_198','text_199','text_200','text_201','text_202','text_203'])shape(10,name).delete();
const values=[['Trạm','06–18h','18–22h','22–06h'],...policy.stations.map(s=>[s.id,...policy.profileFor(s.id).values.map(String)])];
const t=ss[9].tables.add({rows:5,columns:4,left:58,top:223,width:630,height:360,columnWidths:[150,160,160,160],values});
t.borders.assign({fill:'#E8CDD3',width:1,style:'solid'});
for(let r=0;r<5;r++)for(let c=0;c<4;c++){const cell=t.getCell(r,c);cell.fill=r===0?'#9E1B35':r%2?'#FFFFFF':'#F5EDF0';cell.text.style={fontFamily:'Calibri',fontSize:22,color:r===0?'#FFFFFF':'#333333',bold:r===0||c===0};}
set(10,'text_207','Nguồn và khu vực');set(10,'text_208','N01: đường bộ, Bảng 5, vùng A/B/C. N02: máy móc, vùng B. N03/N04: máy móc, vùng A, mốc cơ sở Bảng 1.');
set(10,'text_212','Phạm vi tham chiếu');set(10,'text_213','Bảng dùng dBA theo giờ Việt Nam. Wokwi là dB* mô phỏng. Bảng 1 chưa hiệu chỉnh thời gian Bảng 2; mic dùng dBFS riêng.');
note(10,'Nguồn QCVN 26:2025/BNNMT. N01 dùng Bảng 5 cho giao thông đường bộ tác động khu vực A/B/C: 68 từ 06 đến trước 22 giờ, 58 ban đêm. N02 dùng mốc cơ sở Bảng 1 vùng B: 55/50/45. N03 và N04 vùng A: 50/45/40, giả định nguồn thuộc mục 1.3.3.1. Chưa áp dụng điều chỉnh thời gian Bảng 2, nền hoặc Leq,T. Đây là mốc vận hành demo, chưa kết luận tuân thủ. Thông tư hiệu lực 14/11/2025, có chuyển tiếp cho một số cơ sở đến hết 2026.', ['website/noise-policy.js','src/main.cpp',policy.sourceUrl]);

note(11,'Mic laptop hoạt động trong trình duyệt bằng getUserMedia và Web Audio. Analyser đọc 8192 mẫu PCM mỗi khoảng 100 ms, loại DC, tính RMS rồi đổi sang dBFS. Một mic chỉ thu tại laptop, N01–N04 là nhãn phiên. Đổi trạm hoặc rời tab sẽ dừng thu. Tín hiệu chưa hiệu chuẩn dBA nên không áp các con số dBA vào ô ngưỡng dBFS.', ['website/mic-core.js','website/mic.js']);

set(12,'text_235','Tách theo trạm\nMỗi N01–N04 có data, command và ack riêng\n \nQoS hiện tại\nQoS 0, không giữ bản tin\n \nTheo dõi lệnh\nID và ACK xác nhận kết quả, quá 10 giây báo timeout');
// Replace the retained table's update condition for data without changing geometry.
ss[11].tables.items[0].getCell(1,3).value='Mỗi 2 giây và khi đổi LED / mute';
note(12,'set_noise, use_sensor, set_alert, mute và unmute là action trên cùng topic command. Data gửi định kỳ và khi đổi đầu ra; ACK trả sau xử lý. Các kênh hiện dùng QoS 0, không retain. Offline suy ra sau quá 30 giây không có mẫu, không có topic LWT riêng. Bản tin chưa truyền được khi mất mạng chưa có cơ chế gửi bù toàn bộ.', ['src/main.cpp','middleware/server.cjs','middleware/engine.cjs']);

table(13,[['Topic sau gốc','Hướng / action','Giữ bản tin','Payload JSON minh họa'],['/data','ESP32 gửi lên','Không','{"node":"N01","noise":75,"timestamp":12000,"simulated":true}'],['/command','set_noise','Không','{"id":"cmd-01","node":"N01","action":"set_noise","noise":75}'],['/command','use_sensor','Không','{"id":"cmd-02","node":"N01","action":"use_sensor"}'],['/command','set_alert','Không','{"id":"cmd-03","node":"N01","action":"set_alert","level":2,"limit":68}'],['/command','mute','Không','{"id":"cmd-04","node":"N01","action":"mute","seconds":60}'],['/command','unmute','Không','{"id":"cmd-05","node":"N01","action":"unmute"}'],['/ack','ESP32 gửi lên','Không','{"node":"N01","id":"cmd-04","status":"applied","muted":true}'],['/data','Trường bổ sung','Không','{"muted":false,"appliedLevel":2,"noiseLimit":68,\n"controlSource":"middleware","inputSource":"web"}']]);
note(13,'Các payload là ví dụ rút gọn đúng schema, không phải capture mạng. Dòng data cuối minh họa các trường bổ sung của cùng bản tin. Telemetry còn có timeSynced, inputSource và timestamp uptime. Root topic theo group và node. Firmware/server phải cùng broker, group, ID. N01 cho phép limit 68/58; N02 55/50/45; N03/N04 50/45/40. Các mức này do cấu hình chung sinh ra.', ['src/main.cpp','website/noise-policy.js','middleware/commands.cjs']);

set(14,'text_242','Mỗi lệnh có ID và ACK đúng trạm. Chờ quá 10 giây báo timeout. ESP32 giữ 12 ID gần nhất để tránh thực thi lặp.');
set(14,'text_246','Đăng ký lại MQTT');set(14,'text_247','Sau mỗi lần kết nối, server buộc SUBSCRIBE lại và kiểm tra đủ topic. Khi SUBACK thiếu hoặc bị từ chối, thử lại sau 3 giây.');
note(14,'Đã sửa trường hợp MQTT.js nhớ topic cũ và trả grants rỗng khi reconnect. Module mqtt-subscriptions quản lý đăng ký chủ động, kiểm tra SUBACK, thử lại và bỏ callback cũ sau disconnect. Điều này khác với QoS: hệ thống vẫn dùng QoS 0. ID/ACK giúp theo dõi lệnh nhưng chưa có TLS, tài khoản MQTT/ACL hoặc đăng nhập web để triển khai rộng.', ['middleware/mqtt-subscriptions.cjs','middleware/server.cjs','src/main.cpp','data/verification/mqtt-reconnect.json']);

set(15,'text_256','Kiểm tra node, schema, nguồn và lưu mẫu');set(15,'text_260','Ngưỡng theo trạm và giờ Việt Nam');set(15,'text_264','Ghi đổi mức, sự cố và phục hồi');
note(15,'Mọi mẫu hợp lệ server nhận được ghi samples.jsonl, có timestamp nhận và reference của trạm. Thay đổi mức, đầu ra, online/offline, uptime reset, lệnh, ACK và sự cố đi vào events.jsonl. IncidentStore lưu journal sự cố riêng. API cung cấp mẫu gần nhất, biểu đồ và tải CSV toàn bộ theo trạm. Đóng web không dừng middleware, nhưng tắt server thì không còn tiến trình nhận/ghi.', ['middleware/server.cjs','middleware/engine.cjs','middleware/incident-store.cjs']);

note(16,'Luồng IoT mở sự cố khi đỏ liên tục ít nhất 15 giây trong chuỗi mẫu, phục hồi khi xanh ổn định 15 giây. Mức vàng chưa phục hồi. Đổi mức đỏ ngắn vẫn ghi level_changed. LED/còi tại ESP32 phản ứng theo mức ngay, còn 15 giây quyết định mở hồ sơ ở middleware. Telegram chỉ gửi nếu được bật và cấu hình hợp lệ. Những thời gian này là quy tắc demo, không phải thời gian đo pháp lý.', ['middleware/engine.cjs','middleware/telegram.cjs','src/main.cpp']);

set(17,'text_297','Khôi phục snapshot và lịch sử nhưng chờ mẫu mới để online. Công cụ restart thay server cũ đang chạy ẩn.');
set(17,'text_306','Nhật ký và khoảng mất dữ liệu');set(17,'text_307','Mẫu, đổi mức và đầu ra ghi JSONL. Mất mạng không gửi bù toàn bộ; sự cố có khoảng trống được đánh dấu gián đoạn.');
note(17,'Quá 30 giây không có mẫu thì offline. Khi server khởi động lại, dữ liệu đã lưu còn nhưng trạm phải gửi mẫu mới để online. Khoi-dong-lai-NoiseWatch.vbs gọi script kiểm tra listener/API rồi thay server cũ. Nếu khoảng mất mạng không có mẫu tới server, firmware hiện chưa gửi bù toàn bộ; không được suy ra thời gian ồn trong khoảng đó. Outbox Telegram hỏng được cách ly để không chặn khởi động.', ['start-dashboard.ps1','Khoi-dong-lai-NoiseWatch.vbs','middleware/engine.cjs','middleware/telegram.cjs']);

await image(18,0,path.join(build,'dashboard-crop.png'));
set(18,'text_312','Chọn tuyến đường, dân cư, trường học hoặc bệnh viện.');
set(18,'text_315','MQTT và mẫu gần nhất');set(18,'text_316','Topic, số gói data/ACK, LED/còi và 20 mẫu gần nhất.');
set(18,'text_319','Nhật ký theo trạm');set(18,'text_320','Số đo, đổi mức, sự cố, CSV toàn bộ và phiếu in.');
note(18,'Web có ba chế độ: ESP32 Wokwi tại /, demo trình duyệt tại /demo và mic tại /mic. Ảnh trên slide là giao diện từ kiểm thử Chrome với fixture phần mềm, không phải capture phép đo vật lý. Trong vận hành, MQTT có kết nối chưa đồng nghĩa ESP32 đang gửi mẫu; cần nhìn bộ đếm và tuổi mẫu. Trạm chưa có mẫu mới hiện offline và ghi rõ dữ liệu cũ.', ['website/station.html','website/station.js','website/experience.js','output/browser-review/wokwi-desktop.png','data/verification/browser-review.json']);

set(19,'button_339','THỬ LOA');
set(19,'text_341','Bật mic, cấp quyền và bấm Thử loa\nĐặt ngưỡng rồi bấm Áp dụng ngưỡng\nĐạt / vượt mốc đủ 5 giây mới báo đỏ\nBíp dài 5 giây, nghỉ 1 giây rồi nhắc lại\nDừng mic hoặc xuống dưới mốc để ngắt');
note(19,'Ngưỡng mic mặc định -25 dBFS chỉ là giá trị thử, có thể chỉnh -90 đến 0. Bấm Thử loa để kiểm tra đường phát âm trước. Khi giữ mốc đủ 5 giây, mỗi lượt âm báo 880 Hz kéo dài 5 giây, nghỉ 1 giây rồi nhắc lại nếu vẫn cảnh báo và bật âm. stopBeep hủy âm khi dừng, đổi trạm, đổi ngưỡng hoặc hạ dưới mốc. Trình duyệt/Windows vẫn cần đúng âm lượng và đầu ra loa. Lỗi phát âm không làm mất luồng đọc mic.', ['website/mic.js','website/mic-core.js','website/mic.html']);

// Derive the evidence table from the CURRENT CSV, not old values or screenshots.
const csv=(await fs.readFile(path.join(root,'output/mic-review/mic-N01.csv'),'utf8')).trim().replace(/^\uFEFF/,'').split(/\r?\n/);
const fields=csv[0].split(','),data=csv.slice(1).map(line=>Object.fromEntries(line.split(',').map((v,i)=>[fields[i],v])));
const trigger=data.find(r=>r.alert_active==='true'),before=data.filter(r=>Number(r.over_ms)>0&&r.alert_active==='false').at(-1),recovery=data.find(r=>new Date(r.time_utc)>new Date(trigger.time_utc)&&r.alert_active==='false');
const picked=[data[0],data.find(r=>Number(r.over_ms)>0),data.filter(r=>Number(r.over_ms)<4000&&Number(r.over_ms)>0).at(-1),before,trigger,recovery];
const fmtTime=iso=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date(iso))+'.'+String(new Date(iso).getUTCMilliseconds()).padStart(3,'0');
const dec=s=>String(s).replace('-','−').replace('.',',');
table(20,[['Thời điểm','Trạm','RMS dBFS','Ngưỡng','Vượt (s)','Báo động'],...picked.map(r=>[fmtTime(r.time_utc),r.node,dec(r.dbfs_rms),dec(r.threshold_dbfs),dec(Number(r.over_ms)===0?'0':(Number(r.over_ms)/1000).toFixed(3)),r.alert_active==='true'?'Có':'Không'])]);
set(20,'text_362','Trích CSV kiểm thử mic ngày 28/11/2026, giờ Việt Nam, âm thanh tổng hợp');
set(20,'text_367',`Kết quả quan sát\n${dec((Number(before.over_ms)/1000).toFixed(3))} giây chưa báo động. Tới ${dec((Number(trigger.over_ms)/1000).toFixed(3))} giây, cờ cảnh báo bật. Dưới mốc thì bộ đếm về 0.\n\nChrome dùng âm thanh tổng hợp. Chưa kiểm chứng micro và loa vật lý.`);
note(20,'Các giá trị lấy trực tiếp từ mic-N01.csv của đợt kiểm thử hiện có, chuyển UTC sang giờ Việt Nam. WAV tổng hợp đi qua getUserMedia/Web Audio của Chrome. Bảng chứng minh điều kiện giữ ngưỡng phần mềm và phục hồi, không chứng minh độ chính xác micro vật lý hoặc việc nghe loa. Thời điểm kích hoạt có thể ở mẫu sau mốc 5 giây do chu kỳ lấy mẫu khoảng 100 ms.', ['output/mic-review/mic-N01.csv','data/verification/mic-review.json','tools/verify-mic.cjs']);

table(21,[['Tiêu chí','ESP32 Wokwi qua MQTT','Mic laptop trong trình duyệt'],['Nguồn và đơn vị','Biến trở / input web, 30–110 dB* mô phỏng','PCM từ micro, RMS dBFS tương đối'],['Điều kiện cảnh báo','Đỏ 15 giây mở sự cố, xanh 15 giây phục hồi','Đạt / vượt ngưỡng liên tục 5 giây'],['Đầu ra cảnh báo','LED, OLED, còi và Telegram tùy cấu hình','Banner đỏ, bíp 5 giây, nghỉ 1 giây rồi lặp'],['Phạm vi trạm','4 cấu hình ESP32, topic và engine độc lập','Một mic tại laptop, gắn nhãn từng phiên'],['Lưu trữ','JSONL / JSON, CSV mẫu / sự kiện / sự cố','RAM trong tab, xuất CSV trước khi đóng']]);
note(21,'Wokwi phục vụ kiểm chứng kiến trúc IoT, điều khiển hai chiều và lưu dữ liệu server. Mic thu âm thanh tại laptop để kiểm chứng xử lý tín hiệu và giữ ngưỡng. Demo tại /demo là chế độ thứ ba chỉ chạy trong trình duyệt, có kịch bản xanh 5 giây, đỏ 20 giây và xanh 20 giây. Không gộp dữ liệu ba chế độ thành một phép đo. Bốn trạm Wokwi phải Start từng simulator, còn một mic không đo bốn nơi đồng thời.', ['WEB-MODES.md','website/experience.js','website/mic.js','middleware/server.cjs']);

set(22,'text_408','Đã có luồng IoT bốn tầng, lệnh/ACK, ngưỡng riêng theo trạm và nhật ký dữ liệu. Mic laptop cảnh báo sau 5 giây, âm báo dài 5 giây. Kiểm thử: 50 unit/DOM đạt, bốn firmware build thành công.');
note(22,'Báo cáo hiện có: 50 unit/DOM, 21 kiểm tra giao diện Chrome và 15 kiểm tra mic tổng hợp đạt. MQTT observability có 7 kiểm tra và reconnect nhận dữ liệu ở 3 phiên. Đã quan sát N01 Wokwi nhận mẫu/ACK ở đợt sửa lỗi, không suy ra đã kiểm thử đồng thời cả bốn simulator. Phần cứng ESP32 vật lý, cảm biến/hiệu chuẩn, TLS/ACL, đăng nhập web, cơ sở dữ liệu và xoay log là hướng phát triển.', ['data/verification/release-smoke.json','data/verification/browser-review.json','data/verification/mic-review.json','data/verification/mqtt-observability.json','data/verification/mqtt-reconnect.json','TEST-REPORT.md']);

set(23,'text_424','Bùi Đức Duy · Phạm Qui Dân\nHuỳnh Minh Đức\nNoiseWatch mô phỏng IoT và mic laptop');
note(23,'Nhóm có thể mở dashboard để minh họa mẫu MQTT, chọn trạm, ACK, nhật ký và ngưỡng. Khi hỏi về Wokwi, giải thích vai trò .bin/.elf, diagram.json và simulator. Khi hỏi về thời gian, phân biệt phản ứng LED tức thời, luật sự cố IoT 15 giây, bộ giữ mic 5 giây và độ dài âm báo mic 5 giây. File TXT kèm theo có phần giải thích và kịch bản demo.', ['ho-so/11-GIAI-THICH-MO-HINH-VA-WOKWI.txt']);

const renderDir=path.join(build,'renders-v1');await fs.mkdir(renderDir,{recursive:true});
for(const [i,s]of ss.entries()){const png=await p.export({slide:s,format:'png',scale:1});await fs.writeFile(path.join(renderDir,`slide-${String(i+1).padStart(2,'0')}.png`),new Uint8Array(await png.arrayBuffer()));console.log('Rendered',i+1);}
const candidatePath=path.join(build,'candidate-v1.pptx');await(await PresentationFile.exportPptx(p)).save(candidatePath);
const finalPath=path.join(root,'output/presentation/NoiseWatch-23-slide-Bam-sat-code.pptx');
const {finalizePresentation}=await import(pathToFileURL(path.join(skill,'container_tools/artifact_tool_utils.mjs')).href);
const tables=[7,8,10,12,13,20,21];
const result=await finalizePresentation({workspaceDir:root,candidatePath,finalPath,pythonExecutable:'C:/Users/Admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe',integrityValidatorPath:path.join(skill,'container_tools/inspect_presentation_package_integrity.py'),layoutValidatorPath:path.join(skill,'container_tools/inspect_presentation_layout_geometry.py'),explicitTotalSlideCount:23,requiredNativeTableOwnerSlides:tables,requiredNativeChartOwnerSlides:[],layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry','--validate-heading-fit',...tables.flatMap(n=>['--require-native-table-slide',String(n)])],fontPolicy:{basis:'reference',families:['Calibri','Cambria','Courier New'],referencePath:source,referenceSha256:sourceHash},verifyArtifactToolImport:true,receiptPath:path.join(build,'validation-v1.json')});
console.log(JSON.stringify({finalPath:result.finalPath,slides:23,bytes:result.byteCount}));
