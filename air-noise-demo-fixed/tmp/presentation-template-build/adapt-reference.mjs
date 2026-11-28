import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {PresentationFile,FileBlob} from '@oai/artifact-tool';

const build=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(build,'../..');
const source='C:/Users/Admin/Downloads/Nhom_15_Bao_cao_BOM_khong_gia.pptx';
const skill='C:/Users/Admin/.codex/plugins/cache/openai-primary-runtime/presentations/26.1123.11515/skills/presentations';
const p=await PresentationFile.importPptx(await FileBlob.load(source));
const originals=p.slides.items.slice();
// Copy the reference's own layouts, tables, geometry and typography for the four extra slides.
const wiring=p.slides.addCopy(originals[2].copy());
const rules=p.slides.addCopy(originals[6].copy());
const modes=p.slides.addCopy(originals[8].copy());
const results=p.slides.addCopy(originals[10].copy());
const order=[originals[0],originals[1],originals[2],originals[3],originals[4],wiring,originals[5],originals[6],rules,originals[7],originals[8],modes,originals[9],originals[10],results];
p.slides.reorder(order.map(s=>s.id));
function named(s,name){const a=s.shapes.items.find(x=>x.name===name);if(!a)throw Error('Missing shape '+name);return a;}
function replace(s,oldText,newText){const a=s.shapes.items.find(x=>String(x.text)===oldText);if(!a)throw Error('Missing text: '+oldText);a.text=newText;return a;}
function footer(s,index){const a=s.shapes.items.find(x=>x.name==='page');if(a)a.text=String(index+1).padStart(2,'0');}
function title(s,v){named(s,'title').text=v;}
function rows(s,values){const t=s.tables.items[0];if(t.rows.length!==values.length)throw Error('Row mismatch '+values.length);values.forEach((r,i)=>r.forEach((v,j)=>t.getCell(i,j).value=v));}
function note(s,content,sources){s.speakerNotes.text=content+'\n\nNguồn cấu trúc và thiết kế: Nhom_15_Bao_cao_BOM_khong_gia.pptx.\nNguồn nội dung project: '+sources.join('; ');}
order.forEach(footer);

// 01. Cover.
{
 const s=order[0];title(s,'TRẠM GIÁM SÁT\nVÀ CẢNH BÁO TIẾNG ỒN');
 replace(s,'Thiết kế và mô phỏng hệ thống IoT','NoiseWatch · Thiết kế và mô phỏng hệ thống IoT');
 replace(s,'ESP32 Wokwi, MQTT, Node-RED và web','ESP32 Wokwi, MQTT, Node.js và web');
 note(s,'NoiseWatch là mô phỏng IoT bốn trạm theo dõi tiếng ồn. Bài trình bày theo cấu trúc mẫu: thiết kế tổng thể, phần cứng và BOM, firmware, dịch vụ server, ứng dụng web, dữ liệu và kiểm chứng. Nội dung được đối chiếu với mã nguồn hiện tại. Số dB* là input mô phỏng, chưa phải kết quả đo âm thanh đã hiệu chuẩn.', ['README.md','TEST-REPORT.md']);
}
// 02. Preserve the editable architecture from the supplied deck.
{
 const s=order[1];named(s,'Node-RED').text='Node.js\nCollect, Control\nKeep_alive\nAuth: đề xuất';
 named(s,'MySQL').text='JSONL + JSON\nLưu trữ hiện tại';
 replace(s,'Đầu vào mức ồn\nvà cảm biến DHT22','Input tiếng ồn\nBiến trở / web');
 replace(s,'Topic chức năng\n/auth (đề xuất)\n/telemetry\n/command, /status','Topic theo trạm\n/data\n/command, /ack');
 replace(s,'Mức ồn, trạng thái và ACK đi lên server.\nCấu hình ngưỡng và lệnh điều khiển đi xuống ESP32.','Số đo, trạng thái và ACK đi lên middleware.\nLệnh cảnh báo và điều khiển đi xuống đúng ESP32.');
 note(s,'Thiết kế giữ bốn tầng của mẫu nhưng dùng đúng thành phần đã triển khai: ESP32, broker MQTT, middleware Node.js và dashboard. Middleware phân mức và lưu dữ liệu ở file JSONL/JSON. Mỗi trạm có ba topic data, command, ack. Xác thực MQTT và MySQL là hướng mở rộng, chưa phải thành phần đang chạy. N01–N04 dùng cùng kiến trúc và có Engine riêng.', ['middleware/server.cjs','middleware/fleet.cjs','src/main.cpp']);
}
// 03. Hardware design.
{
 const s=order[2];rows(s,[['Hạng mục','Thiết kế hiện tại','Cách mô phỏng / mở rộng'],
 ['Đầu vào tiếng ồn','Biến trở GPIO33 hoặc giá trị web 30–110 dB*. Chưa có firmware đo micro thật.','Lấy trung bình 12 lần ADC. Web gửi set_noise để kiểm tra đèn, còi và sự cố.'],
 ['Bộ xử lý','ESP32 DevKit C V4; Wi-Fi; mỗi firmware mang ID N01, N02, N03 hoặc N04.','Bốn phiên Wokwi độc lập. Số đo, lệnh, ACK và lịch sử tách theo trạm.'],
 ['Chấp hành','LED xanh/vàng/đỏ, buzzer và OLED SSD1306 hiển thị mức, input, trạng thái còi.','ESP32 kiểm tra lệnh, cập nhật đầu ra và gửi ACK. Mute không tắt LED cảnh báo.'],
 ['Phần cứng thật','Cần chọn micro, thiết kế nguồn, điện trở LED, mạch đệm tải và cách thu âm.','PCB, hộp, cảm biến vật lý và hiệu chuẩn là giai đoạn tiếp theo; chưa được kiểm chứng.']]);
 replace(s,'ESP32 kết nối Wi-Fi. Đầu vào mô phỏng chưa thay thế máy đo dBA/SPL đã hiệu chuẩn.','Project hiện tập trung tiếng ồn. dB* mô phỏng chưa thay thế phép đo dBA/SPL đã hiệu chuẩn.');
 note(s,'Đầu vào thực tế đang dùng trong Wokwi là biến trở, không có DHT22 hay micro laptop trong phiên bản project hiện tại. Web có thể giữ một mức mô phỏng cho từng trạm. Việc bổ sung cảm biến thật cần xác định cách lấy mẫu, đại lượng đo và hiệu chuẩn; không đổi nhãn simulated thành false rồi coi đó là đo vật lý.', ['src/main.cpp','diagram.json','WEB-MODES.md']);
}
// 04. BOM of implemented simulation, no prices.
{
 const s=order[3];title(s,'Part 1. BOM chi tiết – Linh kiện chính');
 named(s,'TextBox 5').text='Định mức cho 01 trạm Wokwi · N01–N04 dùng cùng cấu hình';
 rows(s,[['STT','Linh kiện / vật tư','Thông số / cấu hình hiện tại','SL','Vai trò'],
 ['01','ESP32 DevKit C V4','Vi điều khiển Wi-Fi; logic 3,3 V','1 cái','Xử lý / kết nối'],
 ['02','Biến trở mô phỏng','SIG vào GPIO33; ánh xạ ADC sang 30–110 dB*','1 cái','Input tiếng ồn'],
 ['03','OLED SSD1306','128 × 64; I²C; địa chỉ 0x3C; SDA21 / SCL22','1 cái','Hiển thị trạm'],
 ['04','LED xanh','GPIO27; báo vùng noise < L−5','1 cái','Mức xanh'],
 ['05','LED vàng','GPIO14; báo vùng L−5 đến L','1 cái','Mức vàng'],
 ['06','LED đỏ','GPIO26; báo vùng noise > L','1 cái','Mức đỏ'],
 ['07','Buzzer Wokwi','GPIO25; tone 1400 / 2400 Hz theo mức','1 cái','Cảnh báo âm thanh'],
 ['08','Dây nối mô phỏng','Đấu nối theo diagram.json; chung GND','1 bộ','Liên kết linh kiện']]);
 named(s,'TextBox 8').text='BOM đối chiếu diagram.json; bốn trạm nhân số lượng với 4. Không dự toán giá mua.\nKhi lắp thật cần bổ sung điện trở LED và mạch điều khiển tải phù hợp; Wokwi chưa xác nhận thiết kế điện thực.';
 note(s,'BOM trên liệt kê đúng các thành phần có trong sơ đồ mô phỏng. Ba LED được tách thành ba dòng để dễ đối chiếu chân GPIO. Buzzer Wokwi dùng tone nên không trình bày như còi chủ động 5 V đã được lắp và kiểm tra. Số lượng cho bốn trạm gấp bốn lần từng dòng. Bảng giữ cấu trúc không giá như file mẫu.', ['diagram.json','src/main.cpp','ho-so/03-BOM-WIRING.txt']);
}
// 05. Assembly supplies: keep the proposed list explicitly labelled.
{
 const s=order[4];named(s,'TextBox 5').text='Vật tư đề xuất cho 01 trạm lắp thật · chưa chốt mua sắm';
 rows(s,[['STT','Linh kiện / vật tư','Thông số / yêu cầu lựa chọn','SL','Vai trò'],
 ['09','Breadboard','Khoảng 830 điểm; thử mạch trước khi hàn','1 cái','Thử nghiệm'],
 ['10','Dây jumper Dupont','Chọn đầu nối và chiều dài theo bố trí','1 bộ','Đấu nối'],
 ['11','Cáp USB dữ liệu','Phù hợp cổng ESP32; hỗ trợ truyền dữ liệu','1 sợi','Nạp mã / cấp điện'],
 ['12','Nguồn USB','Nguồn 5 V phù hợp tải; kiểm tra công suất','1 bộ','Cấp nguồn trạm'],
 ['13','PCB đục lỗ','Kích thước theo bố trí linh kiện thực','1 tấm','Lắp bản mẫu'],
 ['14','Header và đầu nối','Chân cắm 2,54 mm; đầu nối nguồn phù hợp','1 bộ','Kết nối tháo lắp'],
 ['15','Hộp bảo vệ','Bố trí lỗ thu âm, OLED, cáp và thông gió','1 cái','Bảo vệ mạch'],
 ['16','Vật tư lắp ráp','Ốc, trụ cách điện, thiếc hàn, co nhiệt','1 bộ','Cố định / hàn']]);
 named(s,'TextBox 8').text='Đây là vật tư đề xuất, chưa phải bản mẫu vật lý đã chế tạo. Chưa bao gồm micro và thiết bị hiệu chuẩn.\nMáy tính, Wi-Fi và middleware là hạ tầng dùng chung; BOM không có đơn giá hoặc tổng tiền.';
 note(s,'Phần vật tư lắp ráp giữ vị trí và kiểu bảng của mẫu, nhưng ghi rõ đây là danh sách cho giai đoạn tiếp theo. Số lượng là định mức đề xuất cho một trạm; chưa khẳng định đã mua hoặc đã lắp. Cảm biến âm thanh thật còn phải được lựa chọn cùng thiết kế mạch và phương pháp hiệu chuẩn.', ['Nhom_15_Bao_cao_BOM_khong_gia.pptx','ho-so/03-BOM-WIRING.txt','WEB-MODES.md']);
}
// 06. Extra slide within Part 1: wiring and fleet identity.
{
 const s=order[5];title(s,'Part 1. Nối dây và bốn trạm độc lập');
 rows(s,[['Thành phần','Chân ESP32','Cấu hình / vai trò'],['Biến trở','3V3, GND, GPIO33','SIG vào ADC. Nguồn mô phỏng: potentiometer.'],['OLED I²C','SDA21 / SCL22','SSD1306 128 × 64; địa chỉ 0x3C.'],['LED xanh / vàng / đỏ','GPIO27 / 14 / 26','Mỗi màu phản ánh mức phân loại của chính trạm.'],['Buzzer','GPIO25 và GND','Phát nhịp cảnh báo; mute 60 giây theo đồng hồ ESP32.']]);
 named(s,'text').text='N01–N04 dùng cùng wiring; khác AIR_NODE_ID. Tránh chạy đồng thời hai thiết bị cùng một ID.';
 note(s,'Có thể dùng cùng sơ đồ nối dây cho bốn trạm, nhưng mỗi bản build phải mang đúng AIR_NODE_ID. Cùng ID sẽ làm dữ liệu và lệnh khó phân biệt giữa các phiên. ESP32 đọc input mỗi một giây và các đầu ra tiếp tục hoạt động ngay cả khi mất kết nối. Đây là sơ đồ mô phỏng; chuyển sang phần cứng thật phải đánh giá điện trở và tải.', ['src/main.cpp','platformio.ini','diagram.json','README.md']);
}
// 07. Firmware.
{
 const s=order[6];rows(s,[['Nhiệm vụ','Xử lý trong firmware','Chu kỳ hiện tại'],['Collect task','Đọc 12 mẫu ADC và lấy trung bình; ánh xạ 30–110 dB*. Telemetry gồm node, noise, inputSource, muted và trạng thái điều khiển.','Đọc mỗi 1 s\nGửi mỗi 2 s'],['Control task','Kiểm tra node, ID lệnh và tham số. Điều khiển LED/còi/OLED, trả ACK. Nhớ 12 ID gần nhất để hạn chế thực thi lặp.','Theo command\nvà trạng thái trạm']]);
 replace(s,'Tiết kiệm điện theo yêu cầu mẫu','Giảm tải mô phỏng và dự phòng cục bộ');
 replace(s,'Đề xuất light-sleep khi nhàn rỗi, giảm hoạt động không cần thiết giữa các lần đo. Trước khi áp dụng phải kiểm tra chu kỳ lấy mẫu, khả năng nhận lệnh MQTT và độ trễ cảnh báo. Firmware cần tự kết nối lại Wi-Fi/MQTT khi gián đoạn.','CPU đặt 80 MHz để giảm tải Wokwi. Quá 20 giây mô phỏng không nhận điều khiển, ESP32 dùng ngưỡng cục bộ. Chưa triển khai light-sleep hoặc đo mức tiết kiệm điện; cần kiểm tra độ trễ MQTT trước khi bổ sung.');
 note(s,'Firmware hiện là một vòng loop với các tác vụ theo thời gian, không khẳng định đã chia thành FreeRTOS task độc lập. Gửi số đo mỗi hai giây theo đồng hồ mô phỏng. Khi lease điều khiển middleware hết 20 giây thì ESP32 chuyển phân mức cục bộ. CPU 80 MHz giảm tải mô phỏng, chưa phải bằng chứng đo điện năng. Light-sleep thuộc hướng mở rộng.', ['src/main.cpp','README.md']);
}
// 08. Four service categories required by the reference.
{
 const s=order[7];rows(s,[['Dịch vụ','Trạng thái và chức năng trong project'],['Authentication','Đề xuất bổ sung tài khoản MQTT, TLS và ACL. Hiện dùng HiveMQ public; kiểm tra node/payload chưa phải xác thực danh tính.'],['Collect','Subscribe data theo trạm; kiểm tra JSON, node và noise trong khoảng 0–150. Mẫu hợp lệ được phân mức và ghi JSONL.'],['Control','Tính mức xanh/vàng/đỏ theo giờ Việt Nam, quản lý sự cố, gửi set_alert và theo dõi ACK bằng mã lệnh.'],['Keep_alive','Dựa tuổi mẫu: quá 30 giây thì offline; quá 10 giây chưa có ACK thì timeout. MQTT có reconnect và keepalive.']]);
 replace(s,'Vượt ngưỡng 5 giây: bật đỏ','Đỏ liên tục 15 giây: mở sự cố');
 replace(s,'An toàn 10 giây: phục hồi','Xanh liên tục 15 giây: phục hồi');
 replace(s,'Ban đêm giảm ngưỡng 5 đơn vị. Xác thực broker và lưu database là phần bổ sung.','L=68 từ 06–22h; L=58 từ 22–06h, giờ Việt Nam. Authentication/ACL là phần cần bổ sung.');
 note(s,'Bốn nhóm dịch vụ giữ đúng cấu trúc mẫu. Ba nhóm Collect, Control, Keep_alive đã có logic tương ứng trong Node.js. Authentication chưa được triển khai trên broker public và cần được nêu riêng để tránh hiểu nhầm. Project không dùng quy tắc 5/10 giây của file tham khảo; code dùng 15 giây mở và 15 giây phục hồi.', ['middleware/server.cjs','middleware/fleet.cjs','middleware/engine.cjs','README.md']);
}
// 09. Extra slide within Part 2: rule boundaries.
{
 const s=order[8];title(s,'Part 2. Luật cảnh báo và mất tín hiệu');
 rows(s,[['Quy tắc','Xử lý theo mã nguồn hiện tại'],['Xanh: noise < L−5','LED xanh, còi tắt. Nếu có sự cố đang mở, xanh liên tục 15 giây mới ghi phục hồi.'],['Vàng: L−5 ≤ noise ≤ L','LED vàng, còi nhịp chậm. Vàng không được tính là thời gian phục hồi sự cố.'],['Đỏ: noise > L','LED đỏ, còi nhịp nhanh. Đỏ liên tục 15 giây mở sự cố, giữ đỉnh từ đầu chuỗi vượt mốc.'],['Gián đoạn số đo','Không có mẫu >30 giây: offline, ngắt tính liên tục và đánh dấu sự cố gián đoạn; không suy ra thời gian đã đo.']]);
 const summary=s.shapes.items.filter(x=>x.name==='text');summary[0].text='Mute 60 giây: LED vẫn báo mức';summary[1].text='ACK timeout: 10 giây';summary[2].text='Các bộ đếm dùng cho vận hành mô phỏng; dB* chưa phải phép đo dBA đã hiệu chuẩn.';
 note(s,'LED và còi phản ánh mức ngay sau xử lý; điều kiện 15 giây dùng để mở hoặc đóng một sự cố kéo dài. Mute chỉ tạm tắt còi 60 giây theo ESP32, không xóa sự cố và không tắt LED. Khi mất số đo hoặc restart, sự cố được đánh dấu gián đoạn, thời gian sự kiện không được cộng cả khoảng trống thành thời gian đo liên tục.', ['middleware/engine.cjs','src/main.cpp','tests/engine.test.cjs']);
}
// 10. MQTT topics.
{
 const s=order[9];replace(s,'Quy ước đề xuất cho Nhóm 15: g15/noise/station01','Topic đang dùng: iot/<group>/airnoise/<node> · node = N01–N04');
 rows(s,[['Topic chức năng','Chiều truyền','Dữ liệu chính'],['data','ESP32 → middleware','node, noise, simulated,\ninputSource, muted'],['command','Middleware → ESP32','node, id, action,\nnoise / level / seconds'],['ack','ESP32 → middleware','node, id, status,\ntrạng thái thiết bị'],['airnoise-real/.../data','Thiết bị → kênh real','Kênh riêng; yêu cầu\nsimulated:false'],['auth / LWT','Đề xuất bổ sung','Chưa có topic auth hoặc\nLWT ứng dụng trong firmware']]);
 replace(s,'Tài khoản MQTT và ACL bảo vệ kết nối broker. Topic auth phục vụ thiết kế xác thực ứng dụng.','QoS 0; lệnh không retain. Middleware kiểm tra node trong payload phải khớp node của topic.');
 note(s,'Topic prefix mặc định dùng MQTT_GROUP của middleware và GROUP_ID trong firmware. Ba topic hiện có là data, command, ack; không đổi tên thành telemetry vì như vậy sẽ lệch code. Kênh airnoise-real có command và ack tương tự nhưng tách dữ liệu mô phỏng. ACK ứng dụng xác nhận kết quả thực thi theo ID, không bảo đảm giao nhận tuyệt đối cho QoS 0.', ['middleware/server.cjs','src/main.cpp','WEB-MODES.md']);
}
// 11. Web/app functions.
{
 const s=order[10];rows(s,[['Chức năng trong mẫu','Đã triển khai cho NoiseWatch'],['Data representation','Hiển thị mức ồn, ba màu, biểu đồ 180 mẫu, thời điểm cập nhật cuối và trạng thái từng trạm.'],['Data management','Lưu mẫu và sự kiện theo node; xem lịch sử sự cố, tải CSV hoặc JSONL. Chưa có bộ lọc truy vấn thời gian đầy đủ.'],['Control GUI','Chọn trạm; chỉnh input mô phỏng 30–110 dB*; quay lại biến trở; mute 60 giây, unmute và xem ACK.'],['Data analysis','Theo dõi đỉnh sự cố, mốc, thời điểm và thời gian khi không gián đoạn. Thống kê tổng hợp theo giờ là hướng mở rộng.']]);
 note(s,'Bốn chức năng được trình bày theo mẫu nhưng chỉ ghi những gì hiện có. Người dùng chưa thể đặt ngưỡng tùy ý hoặc đổi thời gian mute 1–30 giây. Project không có số đo nhiệt độ, độ ẩm. Có số sự cố theo trạm, biểu đồ và peak; chưa có tổng hợp theo giờ hoặc truy vấn tùy ý trong MySQL.', ['website/station.js','website/station.html','middleware/server.cjs']);
}
// 12. Extra Part 3 slide: modes.
{
 const s=order[11];title(s,'Part 3. Ba chế độ và điều khiển theo trạm');
 rows(s,[['Chế độ / phạm vi','Cách sử dụng và giới hạn'],['/demo','Chạy trong trình duyệt; có thanh trượt, âm thanh và kịch bản. Không dùng MQTT, không gửi Telegram, không ghi vào dữ liệu thiết bị.'],['/ — ESP32 Wokwi','Luồng IoT bốn tầng đầy đủ: ESP32, MQTT, Node.js và dashboard. Có command, ACK, sự cố, CSV và phiếu in.'],['/real','Chờ số đo qua kênh thiết bị riêng; không tự tạo số đo và không cho web chỉnh giá trị. Chưa có firmware đo cảm biến thật.'],['Cách ly N01–N04','Lệnh, trạng thái còi, sự cố và lịch sử độc lập. Chọn N03 không làm N01/N02/N04 đổi input hoặc bị mute.']]);
 const extra=s.shapes.items.filter(x=>x.name==='text');extra[0].text='Không nhầm nguồn dữ liệu';extra[1].text='Demo trình duyệt, Wokwi và cảm biến thực tế phải được phân biệt khi trình bày kết quả.';
 note(s,'Dùng demo để giới thiệu nhanh và Wokwi để chứng minh đường truyền IoT đầy đủ. Trang real chỉ mới hoàn thiện phần tiếp nhận và hiển thị; còn cần firmware, cảm biến và hiệu chuẩn. Kiểm thử giao diện xác nhận trang real chờ khi chưa có thiết bị. Những fixture trong kiểm tra Chrome không được trình bày thành kết quả đo vật lý.', ['WEB-MODES.md','website/experience.js','tests/experience.test.cjs']);
}
// 13. Data storage, real features versus MySQL proposal.
{
 const s=order[12];replace(s,'Thiết kế MySQL phục vụ lưu trữ và database query','Lưu trữ hiện tại: JSONL/JSON · MySQL là hướng mở rộng');
 rows(s,[['Nhóm dữ liệu','Tệp và nội dung hiện tại'],['Mẫu đo','samples.jsonl: node, at, noise, limit, level và nguồn input. Dữ liệu kênh real được lưu riêng trong data/real.'],['Sự kiện và sự cố','events.jsonl và incidents.jsonl: ID, trạm, thời điểm, đỉnh, trạng thái và cờ gián đoạn. Journal sự cố không bị giới hạn bởi cửa sổ sự kiện.'],['Snapshot và hàng đợi','state.json giữ số đo cuối, biểu đồ và sự cố mở. telegram-outbox.json giữ tin chờ, đã gửi hoặc lỗi qua restart.']]);
 replace(s,'Truy vấn và phân tích','Khôi phục và xuất dữ liệu');
 replace(s,'Ví dụ: chọn trạm 01 trong 24 giờ gần nhất, lọc sự kiện đỏ và xem thời điểm bắt đầu/kết thúc. Đếm sự kiện, cộng thời lượng cảnh báo, tìm mức cao nhất theo từng giờ để hỗ trợ đánh giá.','API lọc theo trạm, xuất CSV mẫu/sự cố và phiếu in. Restart giữ số đo ở trạng thái offline đến khi có mẫu mới; kênh real nạp lại 300 sự kiện gần nhất.');
 replace(s,'Phân tích riêng dBFS và dB giả lập. Mẫu hiện tại ở RAM, sự kiện ở file.','Chưa có MySQL, truy vấn theo khoảng thời gian đầy đủ hoặc xoay log tự động.');
 note(s,'Để bám cấu trúc Database của mẫu mà không mô tả sai project, phần này giải thích lưu trữ file đang chạy và nêu MySQL là bước tiếp theo. Mẫu/sự kiện được ghi nối tiếp và có snapshot. Các bản sửa mới giữ file Telegram hỏng trong .corrupt-* thay vì làm server không khởi động, đồng thời đọc lại lịch sử real mà không phát lại thông báo cũ.', ['middleware/server.cjs','middleware/real-runtime.cjs','middleware/incident-store.cjs','middleware/telegram.cjs']);
}
// 14. Verification scenario.
{
 const s=order[13];title(s,'Kịch bản kiểm chứng hệ thống');
 rows(s,[['Điểm kiểm tra','Bằng chứng cần quan sát'],['Thu thập / cách ly','Chạy bốn trạm; thay đổi riêng N03 bằng web hoặc biến trở. Kiểm tra telemetry và dashboard đúng trạm, ba trạm khác không đổi.'],['Cảnh báo / phục hồi','Giữ đỏ ≥15 giây để mở sự cố, rồi giữ xanh ≥15 giây để phục hồi. Đối chiếu mã sự cố, đỉnh và lịch sử lưu.'],['Điều khiển / ACK','Mute N03 trong 60 giây; kiểm tra ACK applied, LED vẫn phản ánh mức. Lệnh không ACK sau 10 giây phải hiển thị timeout.'],['Kết nối / restart','Dừng một trạm: quá 30 giây phải offline. Restart middleware: giữ lịch sử, đánh dấu gián đoạn; chạy lại trạm thì nhận mẫu mới.']]);
 const bottom=s.shapes.items.filter(x=>x.name==='text');bottom[0].text='Xuất CSV hoặc phiếu sự cố để đối chiếu dữ liệu theo trạm.';bottom[1].text='Khi demo, nói rõ đang dùng trình duyệt, ESP32 Wokwi hay cảm biến vật lý.';
 note(s,'Trước demo chạy middleware và các trạm Wokwi cần dùng. Thử N03 để người xem thấy rõ các trạm khác độc lập. Trong thời gian chờ 15 giây có thể giải thích chuỗi data, command và ack. Nếu không có Wokwi thì dùng demo trình duyệt nhưng phải nêu rõ giới hạn. Không tự đánh dấu nghe còi hoặc kiểm tra điện thoại là đạt chỉ từ telemetry.', ['README.md','ho-so/06-HUONG-DAN-CHAY-VA-DEMO.txt','ho-so/10-KET-QUA-KIEM-THU.txt']);
}
// 15. Results and completion path.
{
 const s=order[14];title(s,'Kết quả kiểm thử và hướng hoàn thiện');
 rows(s,[['Hạng mục','Kết quả và phạm vi bằng chứng'],['Kiểm thử tự động','30/30 đạt: logic, DOM, lưu trữ, sự cố và Telegram transport giả lập. Gồm 25 test cấp cao nhất và 5 trường hợp con.'],['MQTT tích hợp','Đạt với 4 thiết bị phần mềm qua broker thật: lệnh/ACK tách trạm, CSV, khôi phục số đo và sự kiện sau restart.'],['Giao diện Chrome','18/18 kiểm tra đạt: ba chế độ, desktop và viewport 390/320px, ACK/timeout bằng fixture, CSV và PDF. Chưa phải điện thoại thật.'],['Gói cài sạch','ZIP mới giải nén riêng, npm ci thành công, 30/30 test đạt; server và ba chế độ web hoạt động, mã runtime được đối chiếu hash.']]);
 const bottom=s.shapes.items.filter(x=>x.name==='text');bottom[0].text='Bằng chứng Wokwi và Telegram thật của đợt trước được lưu riêng trong TEST-REPORT.md.';bottom[1].text='Cần thử OLED/LED/còi, điện thoại thật, cảm biến và hiệu chuẩn; bổ sung auth/TLS, MySQL.';
 note(s,'Các kết quả phần mềm và Chrome ở đây đã chạy trong đợt cập nhật. Nhật ký project cũng có kiểm thử Wokwi và Telegram thật trước đó; không gộp chúng thành một đợt thử phần cứng mới. Các phần còn chờ phải giữ đúng nhãn: âm thanh thực, điện thoại, cảm biến vật lý, hiệu chuẩn và thử cắt Internet. Hướng mở rộng có thể gồm TLS/ACL, MySQL và tiết kiệm điện sau khi đánh giá yêu cầu.', ['TEST-REPORT.md','data/verification/browser-review.json','data/verification/release-smoke.json','tests/fleet-integration.cjs']);
}

const renderDir=path.join(build,'renders');await fs.mkdir(renderDir,{recursive:true});
for(const [i,s]of p.slides.items.entries()){
 const blob=await p.export({slide:s,format:'png',scale:1});await fs.writeFile(path.join(renderDir,`slide-${String(i+1).padStart(2,'0')}.png`),new Uint8Array(await blob.arrayBuffer()));console.log('Rendered',i+1);
}
const candidatePath=path.join(build,'noisewatch-theo-mau-draft-v2.pptx');
await(await PresentationFile.exportPptx(p)).save(candidatePath);
const {finalizePresentation}=await import(pathToFileURL(path.join(skill,'container_tools/artifact_tool_utils.mjs')).href);
const tables=Array.from({length:13},(_,i)=>i+3),finalPath=path.join(root,'output/presentation/NoiseWatch-Theo-cau-truc-Nhom-15-v2.pptx');
await fs.mkdir(path.dirname(finalPath),{recursive:true});
const result=await finalizePresentation({workspaceDir:root,candidatePath,finalPath,
 pythonExecutable:'C:/Users/Admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe',
 integrityValidatorPath:path.join(skill,'container_tools/inspect_presentation_package_integrity.py'),layoutValidatorPath:path.join(skill,'container_tools/inspect_presentation_layout_geometry.py'),
 explicitTotalSlideCount:15,requiredNativeTableOwnerSlides:tables,requiredNativeChartOwnerSlides:[],
 layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry','--validate-heading-fit',...tables.flatMap(i=>['--require-native-table-slide',String(i)])],
 fontPolicy:{basis:'reference',families:['Arial'],referencePath:source,referenceSha256:createHash('sha256').update(await fs.readFile(source)).digest('hex')},
 verifyArtifactToolImport:true,receiptPath:path.join(build,'validation-final-v2.json')});
console.log(JSON.stringify({finalPath:result.finalPath,sha256:result.finalSha256,bytes:result.byteCount,layout:result.presentationLayout.finding_count},null,2));
