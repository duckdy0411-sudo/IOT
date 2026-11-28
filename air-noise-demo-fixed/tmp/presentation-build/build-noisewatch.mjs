import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {Presentation,PresentationFile} from '@oai/artifact-tool';

const build=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(build,'../..');
const out=path.join(root,'output/presentation');
const renderDir=path.join(build,'renders');
const skill='C:/Users/Admin/.codex/plugins/cache/openai-primary-runtime/presentations/26.1123.11515/skills/presentations';
const runtime='C:/Users/Admin/.cache/codex-runtimes/codex-primary-runtime/dependencies';
await fs.mkdir(out,{recursive:true});await fs.mkdir(renderDir,{recursive:true});
const p=Presentation.create({slideSize:{width:1280,height:720}});
const C={bg:'#F5F4EF',ink:'#12343B',teal:'#087F73',muted:'#52686C',light:'#BDD7D1',white:'#FFFFFF',gold:'#E6B85C'};
const imageBytes=Object.fromEntries(await Promise.all(['demo','dashboard','report'].map(async name=>[name,new Uint8Array(await fs.readFile(path.join(build,'assets',name+'.png')))])));
let n=0;
function text(s,value,x,y,w,h,size=28,color=C.ink,bold=false){
 const a=s.shapes.add({geometry:'textbox',name:typeof value==='string'?value.slice(0,55):'Text',position:{left:x,top:y,width:w,height:h},fill:'none',line:{fill:'none',width:0}});
 a.text=value;a.text.style={typeface:'Arial',fontSize:size,color,bold,autoFit:'none',wrap:'square',insets:0};return a;
}
function slide(title,{dark=false,notes='',sources=[]}={}){
 const s=p.slides.add();n++;s.background.fill=dark?C.ink:C.bg;
 if(title)text(s,title,72,64,1136,90,48,dark?C.white:C.ink,true);
 text(s,String(n).padStart(2,'0'),1155,674,53,24,16,dark?C.light:C.muted);
 s.speakerNotes.text=notes+'\n\nNguồn trong project: '+sources.join('; ');return s;
}
function table(s,values,{x=72,y=175,w=1136,h=380,widths,size=26}={}){
 const t=s.tables.add({rows:values.length,columns:values[0].length,left:x,top:y,width:w,height:h,values,...(widths?{columnWidths:widths}:{})});
 t.borders.assign({fill:'#D2DDDA',width:0.8,style:'solid'});
 t.cells.block({row:0,column:0,rowCount:values.length,columnCount:values[0].length}).assign({fill:C.bg,textStyle:{typeface:'Arial',fontSize:size,color:C.ink},margins:{left:17,right:17,top:13,bottom:13},anchor:'center'});
 for(let r=0;r<values.length;r++)t.rows[r].height=h/values.length;
 const head=t.cells.block({row:0,column:0,rowCount:1,columnCount:values[0].length});head.assign({fill:C.ink,textStyle:{typeface:'Arial',fontSize:size,bold:true,color:C.white}});
 return t;
}
function image(s,name,position,alt){s.images.add({blob:imageBytes[name],contentType:'image/png',position,fit:'contain',alt});}

// 01. Minimal cover with native, editable typography.
{
 const s=slide(null,{dark:true,notes:'NoiseWatch là đồ án mô phỏng hệ thống giám sát và cảnh báo tiếng ồn tại bốn trạm. Phần trình bày tập trung vào luồng IoT hai chiều: ESP32 gửi dữ liệu lên web và nhận lại lệnh có xác nhận. Số dB* trong demo là giá trị mô phỏng, chưa phải phép đo âm thanh đã hiệu chuẩn. Bài trình bày sử dụng trạng thái project và kết quả kiểm thử ghi nhận ngày 27/11/2026.',sources:['README.md','TEST-REPORT.md']});
 text(s,'ĐỒ ÁN INTERNET OF THINGS',76,76,1050,38,25,C.light,true);
 text(s,'NoiseWatch',72,180,1136,145,110,C.white,true);
 text(s,'Giám sát và cảnh báo tiếng ồn',76,363,1100,90,50,C.white,true);
 text(s,'Mô phỏng ESP32 · MQTT · Node.js · Dashboard',76,482,1100,60,29,C.light);
 text(s,'Bản trình bày kỹ thuật · 27/11/2026',76,610,1080,34,22,C.light);
}
// 02. Problem framing.
{
 const s=slide('Bài toán giám sát tiếng ồn',{notes:'Một con số tức thời cho biết mức đang hiển thị nhưng chưa mô tả được một sự cố kéo dài. Người vận hành còn cần biết trạm nào đang vượt mốc, sự cố bắt đầu khi nào và dữ liệu có bị gián đoạn hay không. Đề tài giải quyết các nhu cầu đó bằng lịch sử đo, luật cảnh báo theo thời gian và trạng thái kết nối. Tất cả vị trí trong mô phỏng là bối cảnh minh họa, không phải kết quả khảo sát địa điểm thật.',sources:['ho-so/01-BAO-CAO-KY-THUAT.txt']});
 text(s,'Một số đo tức thời chưa mô tả\nđược một sự cố kéo dài',72,190,1110,165,53,C.ink,true);
 text(s,'Theo dõi nhiều vị trí',72,420,500,45,31,C.teal,true);
 text(s,'Biết đúng trạm đang cảnh báo\nvà trạng thái kết nối của trạm đó.',72,479,510,110,29);
 text(s,'Xem lại diễn biến',680,420,520,45,31,C.teal,true);
 text(s,'Giữ lịch sử, thời điểm và đỉnh sự cố\nđể kiểm tra sau khi cảnh báo kết thúc.',680,479,520,110,29);
}
// 03. Station inventory.
{
 const s=slide('Bốn trạm, một hệ thống',{notes:'N01 đến N04 đều theo dõi cùng một đại lượng tiếng ồn, tương ứng bốn vị trí giao thông minh họa. Mỗi trạm có mã định danh, dữ liệu, lệnh điều khiển, ACK và lịch sử độc lập. Ví dụ, đặt mức đỏ hoặc tắt còi N03 phải không ảnh hưởng N01, N02 và N04. Các giá trị đầu vào hiện được tạo bằng biến trở Wokwi hoặc lệnh từ web.',sources:['middleware/fleet.cjs','src/main.cpp','README.md']});
 table(s,[['Mã trạm','Vị trí mô phỏng'],['N01','Khu dân cư gần đường lớn'],['N02','Khu dân cư gần giao lộ'],['N03','Trường học gần đường'],['N04','Bệnh viện gần đường']],{h:380,widths:[210,926],size:28});
 text(s,'Mỗi trạm có số đo, lệnh, ACK và lịch sử riêng',72,604,1136,50,30,C.teal,true);
}
// 04. Architecture.
{
 const s=slide('Kiến trúc IoT bốn tầng',{notes:'Tầng thiết bị dùng ESP32 để đọc input và điều khiển OLED, LED, còi. Tầng mạng dùng Wi-Fi và MQTT để truyền telemetry, lệnh và ACK. Tầng middleware là Node.js, thực hiện xác thực dữ liệu, tính mức, quản lý sự cố và lưu trữ. Tầng ứng dụng cung cấp dashboard, xuất CSV, phiếu sự cố và trạng thái Telegram. Middleware chạy độc lập nên việc đóng trang web không dừng xử lý tự động.',sources:['middleware/server.cjs','middleware/engine.cjs','src/main.cpp','ho-so/02-SO-DO-LUONG.mmd']});
 table(s,[['Tầng','Thành phần','Vai trò chính'],['Thiết bị','ESP32 / Wokwi','Đọc input, điều khiển OLED / LED / còi'],['Mạng','Wi-Fi + MQTT','Truyền số đo, lệnh và ACK'],['Middleware','Node.js','Phân mức, quản lý sự cố, lưu dữ liệu'],['Ứng dụng','Web + Telegram','Theo dõi, điều khiển và nhận cảnh báo']],{h:395,widths:[205,300,631],size:25});
 text(s,'Luồng hai chiều: dữ liệu đi lên, lệnh và xác nhận đi về',72,611,1136,45,28,C.teal,true);
}
// 05. Hardware mapping.
{
 const s=slide('Thiết bị tại mỗi trạm',{notes:'Firmware dùng ESP32, biến trở tại GPIO33, màn hình OLED I2C và ba LED cùng còi. Đầu vào ADC được lấy trung bình 12 lần rồi ánh xạ về 30 đến 110 dB*. Đây chỉ là công thức tạo input cho mô phỏng, không phải chuyển đổi điện áp micro thành dBA. Firmware đọc input mỗi một giây và gửi dữ liệu mỗi hai giây theo đồng hồ mô phỏng; nếu máy chậm thì thời gian Wokwi có thể khác thời gian thực.',sources:['src/main.cpp','diagram.json','ho-so/03-BOM-WIRING.txt']});
 table(s,[['Thành phần','Chân ESP32','Chức năng'],['Biến trở','GPIO33','Tạo input mô phỏng 30–110 dB*'],['OLED I2C','SDA 21 / SCL 22','Hiển thị mức và trạng thái trạm'],['LED xanh / vàng / đỏ','27 / 14 / 26','Hiển thị ba mức cảnh báo'],['Buzzer','GPIO25','Phát còi theo mức; hỗ trợ mute']],{h:380,widths:[330,280,526],size:25});
 text(s,'dB* là dữ liệu mô phỏng, chưa phải dBA đã hiệu chuẩn',72,604,1136,50,29,C.teal,true);
}
// 06. Protocol.
{
 const s=slide('MQTT và xác nhận lệnh',{notes:'Mỗi trạm có ba topic dưới đường dẫn iot/group/airnoise/node. Topic data đưa số đo lên middleware; command đưa lệnh xuống ESP32; ack đưa kết quả thực thi lên. Middleware kiểm tra mã node trong payload phải khớp topic. Lệnh có mã riêng để đối chiếu ACK. Quá 10 giây chưa nhận ACK thì lệnh timeout; giao diện chỉ ghi đã thực thi khi có ACK applied. Cơ chế ACK ứng dụng không biến QoS 0 thành bảo đảm giao nhận tuyệt đối.',sources:['middleware/server.cjs','middleware/fleet.cjs','middleware/engine.cjs','src/main.cpp','ho-so/04-MQTT-API.txt']});
 const rows=[['DATA','ESP32 → Middleware','noise, node, nguồn input và trạng thái thiết bị'],['COMMAND','Middleware → ESP32','set_noise · use_sensor · mute · unmute · set_alert'],['ACK','ESP32 → Middleware','id lệnh + node + applied / rejected']];
 rows.forEach((r,i)=>{const y=185+i*132;text(s,r[0],72,y,220,55,34,C.teal,true);text(s,r[1],330,y,860,47,31,C.ink,true);text(s,r[2],330,y+53,860,65,26,C.muted);});
 text(s,'Không có ACK sau 10 giây → timeout',72,618,1136,46,31,C.ink,true);
}
// 07. Rules.
{
 const s=slide('Phân mức và xử lý sự cố',{notes:'Giới hạn L trong code thay đổi theo giờ Việt Nam: 68 từ 06 giờ đến trước 22 giờ và 58 trong khoảng còn lại. Xanh là nhỏ hơn L trừ 5, vàng là từ L trừ 5 đến L, đỏ là lớn hơn L. Đỏ liên tục ít nhất 15 giây theo chuỗi mẫu nhận được mới mở sự cố; xanh liên tục 15 giây mới phục hồi. Mất số đo hơn 30 giây thì offline và ngắt tính liên tục. Các mốc dùng để minh họa, không phải kết luận tuân thủ từ số đo thật.',sources:['middleware/engine.cjs','src/main.cpp','README.md']});
 text(s,'Mốc trong code: L = 68 ban ngày; L = 58 ban đêm',72,166,1136,49,28,C.muted);
 table(s,[['Mức','Điều kiện input','Đầu ra'],['Xanh','noise < L−5','LED xanh, còi tắt'],['Vàng','L−5 ≤ noise ≤ L','LED vàng, còi nhịp chậm'],['Đỏ','noise > L','LED đỏ, còi nhịp nhanh']],{y:239,h:245,widths:[205,390,541],size:26});
 text(s,'15 giây',72,529,330,66,49,C.teal,true);text(s,'Đỏ → mở sự cố\nXanh → phục hồi',72,595,500,62,26);
 text(s,'30 giây',702,529,330,66,49,C.teal,true);text(s,'Không nhận số đo → offline\nKhoảng trống được ghi là gián đoạn',702,595,505,62,25);
}
// 08. Modes and actual browser screenshot.
{
 const s=slide('Ba chế độ trải nghiệm',{notes:'Demo web chạy hoàn toàn trong trình duyệt, phù hợp giới thiệu nhanh các mức cảnh báo và quy tắc thời gian. Chế độ Wokwi là luồng IoT đầy đủ có ESP32, MQTT, middleware và web. Chế độ real dùng kênh MQTT riêng, chờ thiết bị và không cho sửa số đo từ web. Hiện chưa có firmware đo cảm biến thật. Ảnh ở đây được lấy trong kiểm thử Chrome với dữ liệu demo, không phải đo âm thanh ngoài thực tế.',sources:['WEB-MODES.md','website/experience.js','output/browser-review/demo-desktop.png']});
 const labels=[['/demo','Chạy ngay trong trình duyệt;\nkhông gửi lệnh tới ESP32.'],['/','ESP32 Wokwi và MQTT;\ncó lệnh điều khiển, ACK.'],['/real','Chờ dữ liệu cảm biến;\nkhông cho chỉnh số đo.']];
 labels.forEach((r,i)=>{const y=184+i*146;text(s,r[0],72,y,410,44,35,C.teal,true);text(s,r[1],72,y+52,435,82,26);});
 image(s,'demo',{left:540,top:185,width:668,height:435},'Ảnh demo NoiseWatch trong Chrome, dữ liệu mô phỏng trong trình duyệt');
 text(s,'Ảnh giao diện từ bài kiểm thử Chrome',540,628,668,30,20,C.muted);
}
// 09. Dashboard proof.
{
 const s=slide('Dashboard và cách ly trạm',{notes:'Dashboard thể hiện bốn trạm ở đầu trang và chi tiết trạm đang chọn ở phần dưới. Từ web có thể đặt input mô phỏng, chuyển về biến trở hoặc tắt còi tạm thời. Code có xử lý hủy giá trị thanh kéo đang chờ khi chuyển trạm để tránh gửi nhầm sang trạm khác. Ảnh trong slide này dùng fixture của bài kiểm thử giao diện, được ghi rõ là thiết bị giả Node.js. Kết quả định tuyến MQTT và ACK được kiểm tra riêng bằng bốn thiết bị phần mềm.',sources:['website/station.js','tests/dashboard.test.cjs','tests/fleet-integration.cjs','output/browser-review/wokwi-desktop.png']});
 image(s,'dashboard',{left:72,top:175,width:760,height:450},'Dashboard NoiseWatch chọn N03, trạng thái được cấp bởi fixture UI');
 text(s,'Chọn đúng trạm',884,195,325,55,31,C.teal,true);
 text(s,'Số đo và trạng thái\nđược tách theo N01–N04.',884,257,325,118,28);
 text(s,'Điều khiển có ACK',884,420,325,55,31,C.teal,true);
 text(s,'Theo dõi lệnh đang chờ,\nđã thực thi hoặc timeout.',884,485,325,120,28);
 text(s,'Ảnh từ kiểm thử giao diện bằng fixture; không phải cảm biến thật',72,641,1136,30,20,C.muted);
}
// 10. Storage.
{
 const s=slide('Lưu trữ và khôi phục',{notes:'Các bản ghi dạng JSONL được ghi nối tiếp, trong khi state.json giữ snapshot gần nhất để khôi phục. Journal sự cố được lưu riêng để không mất lịch sử khi cửa sổ sự kiện đầy. Kênh real được tách thành thư mục data/real. Sau restart, số đo cũ vẫn còn nhưng trạm phải ở trạng thái offline đến khi có mẫu mới. Hai bản sửa mới giúp nạp lại tối đa 300 sự kiện kênh real và giữ bản sao outbox Telegram hỏng để server vẫn khởi động. Hệ thống chưa có xoay log tự động.',sources:['middleware/server.cjs','middleware/real-runtime.cjs','middleware/incident-store.cjs','middleware/telegram.cjs','TEST-REPORT.md']});
 table(s,[['Tệp dữ liệu','Nội dung'],['samples.jsonl','Chuỗi mẫu theo trạm'],['events.jsonl','Kết nối, lệnh và sự kiện'],['incidents.jsonl','Journal sự cố độc lập'],['state.json','Số đo cuối, biểu đồ, sự cố đang mở'],['telegram-outbox.json','Thông báo đang chờ / đã gửi / lỗi']],{h:400,widths:[440,696],size:25});
 text(s,'Restart giữ dữ liệu và đánh dấu offline đến khi có mẫu mới',72,622,1136,45,28,C.teal,true);
}
// 11. Notifications and print export.
{
 const s=slide('Telegram và phiếu sự cố',{notes:'Khi đã cấu hình bot và Chat ID, middleware xếp hàng một tin mở sự cố và một tin phục hồi theo mã sự cố. Lỗi mạng hoặc 429 được thử lại; lỗi cấu hình 400, 401, 403 được ghi nhận thất bại để kiểm tra. Hàng đợi lưu trên đĩa nên tiếp tục sau restart. Phiếu cho phép xem thông tin và lưu PDF. Ảnh phiếu N03 là dữ liệu fixture để kiểm tra luồng in, không phải minh chứng đo vật lý. Nhật ký project có bằng chứng Telegram thật ở lần thử trước, còn các bài kiểm thử cập nhật đã tắt gửi tin thật.',sources:['middleware/telegram.cjs','middleware/incident-report.cjs','TELEGRAM.md','TEST-REPORT.md','output/browser-review/incident-N03.pdf']});
 text(s,'Thông báo theo sự cố',72,190,590,55,34,C.teal,true);
 text(s,'Đỏ kéo dài → cảnh báo mở\nXanh ổn định → tin phục hồi',72,261,590,116,30);
 text(s,'Theo dõi kết quả gửi',72,425,590,48,32,C.teal,true);
 text(s,'Có trạng thái chờ, gửi thành công\nvà lỗi; thử lại khi mạng gián đoạn.',72,490,590,118,28);
 image(s,'report',{left:717,top:177,width:487,height:466},'Phiếu sự cố N03 xuất bằng Chrome, dữ liệu fixture kiểm thử');
 text(s,'Phiếu N03 từ dữ liệu kiểm thử',717,647,487,30,20,C.muted);
}
// 12. Evidence-backed results.
{
 const s=slide('Kết quả kiểm thử',{notes:'Bộ kiểm thử tự động hiện đạt 30 trên 30, gồm 25 test cấp cao nhất và 5 trường hợp con. Kiểm thử Chrome có 18 bước đạt, kiểm tra ba chế độ, bố cục desktop và viewport mobile, demo, CSV và PDF. Bài MQTT sử dụng bốn thiết bị phần mềm qua broker thật và đạt định tuyến lệnh, ACK, cách ly, CSV, khôi phục sau restart. ZIP ứng viên đã được giải nén mới rồi npm ci và test lại. Các kết quả này không đồng nghĩa đã thử cảm biến vật lý hoặc điện thoại thật. Bằng chứng Wokwi trước đây được ghi riêng trong TEST-REPORT.',sources:['TEST-REPORT.md','data/verification/release-smoke.json','data/verification/browser-review.json','tests/fleet-integration.cjs']});
 text(s,'30/30',72,190,515,135,100,C.teal,true);
 text(s,'Kiểm thử tự động đạt',72,343,530,55,32,C.ink,true);
 text(s,'Logic, DOM, lưu trữ và Telegram giả lập',72,411,520,95,27,C.muted);
 text(s,'18/18',704,190,504,135,100,C.teal,true);
 text(s,'Kiểm tra Chrome đạt',704,343,504,55,32,C.ink,true);
 text(s,'Ba chế độ, desktop / viewport mobile,\nCSV và xuất PDF',704,411,504,95,27,C.muted);
 text(s,'MQTT: 4 thiết bị phần mềm qua broker thật → đạt',72,556,1136,52,30,C.ink,true);
 text(s,'ZIP: cài sạch thành công, chạy lại 30 test → đạt',72,621,1136,43,28,C.muted);
}
// 13. Demo script.
{
 const s=slide('Kịch bản demo 3–4 phút',{notes:'Trước khi demo cần chạy middleware và các trạm Wokwi dự định dùng. Bắt đầu với trạng thái xanh để người xem nhận ra giá trị nền, sau đó chọn riêng N03 và đưa lên đỏ. Trong lúc đợi 15 giây, chỉ ra N01, N02 và N04 không thay đổi. Khi sự cố mở, thực hiện mute và xem ACK applied. Đưa N03 về xanh, chờ phục hồi, rồi xem phiếu hoặc tải CSV. Có thể dừng một trạm để minh họa offline nếu thời lượng cho phép. Chỉ dùng demo web dự phòng khi không thể chạy Wokwi và phải nói rõ chế độ.',sources:['README.md','ho-so/06-HUONG-DAN-CHAY-VA-DEMO.txt']});
 const steps=['Mở dashboard và xác nhận bốn trạm đang online','Chọn N03, đặt Đỏ · L+7; kiểm tra trạm khác không đổi','Giữ đỏ ít nhất 15 giây để mở sự cố','Tắt còi 60 giây và quan sát ACK của N03','Đưa N03 về xanh, chờ phục hồi 15 giây','Mở phiếu sự cố hoặc tải CSV theo trạm'];
 steps.forEach((v,i)=>{const y=183+i*76;text(s,String(i+1).padStart(2,'0'),72,y-3,85,58,40,C.teal,true);text(s,v,182,y,1026,62,29);});
}
// 14. Limits.
{
 const s=slide('Giới hạn và hướng phát triển',{notes:'Đề tài hiện đáp ứng luồng mô phỏng IoT và có các kiểm thử phần mềm, MQTT, giao diện. Tuy vậy, biến trở chưa phải cảm biến đo tiếng ồn và số dB* không phải dBA đã hiệu chuẩn. Broker public chưa có xác thực, phân quyền hay mã hóa phù hợp triển khai thật. Wokwi có thể chậm theo tải máy. Các bước tiếp theo gồm kiểm tra OLED, LED, còi, điện thoại thật; xây dựng firmware cảm biến và hiệu chuẩn; bổ sung bảo mật MQTT và quản lý dung lượng log nếu chạy dài hạn.',sources:['WEB-MODES.md','README.md','TEST-REPORT.md']});
 text(s,'Phạm vi hiện tại',72,184,510,58,34,C.teal,true);
 text(s,'Input bằng biến trở hoặc web;\nchưa có firmware cảm biến thật.',72,274,510,112,30);
 text(s,'MQTT public dùng cho demo;\nthời gian Wokwi phụ thuộc tải máy.',72,440,510,124,30);
 text(s,'Bước tiếp theo',699,184,509,58,34,C.teal,true);
 text(s,'Thử OLED / LED / còi và điện thoại.\nHoàn thiện cảm biến, hiệu chuẩn.\nBổ sung TLS, phân quyền và xoay log.',699,274,509,253,30);
 text(s,'Chưa dùng số dB* để kết luận vi phạm tiếng ồn',72,619,1136,46,29,C.ink,true);
}
// 15. Closing.
{
 const s=slide('Tổng kết và trao đổi',{dark:true,notes:'NoiseWatch minh họa được một hệ thống IoT hai chiều với bốn trạm độc lập, xử lý sự cố theo thời gian, lưu dữ liệu và điều khiển có ACK. Điểm cần nhấn mạnh là độ rõ ràng của trạng thái: chưa có dữ liệu thì chờ, chưa có ACK thì chưa coi là đã thực thi, mất dữ liệu thì không suy ra thời gian đo liên tục. Giai đoạn tiếp theo là kiểm tra trực tiếp phần hiển thị, còi và chuyển sang cảm biến đã hiệu chuẩn. Có thể mời giảng viên chọn một trạm hoặc một tình huống để demo.',sources:['README.md','TEST-REPORT.md']});
 text(s,'Bốn trạm độc lập\nĐiều khiển có ACK\nSự cố có lịch sử',72,210,1110,265,55,C.white,true);
 text(s,'Luồng mô phỏng đã được kiểm thử;\nđo thực tế cần cảm biến và hiệu chuẩn.',72,517,1120,100,30,C.light);
}

if(p.slides.items.length!==15)throw new Error('Expected exactly 15 slides');
if(!process.argv.includes('--validate-only'))for(const [i,s]of p.slides.items.entries()){
 const png=await p.export({slide:s,format:'png',scale:1});
 await fs.writeFile(path.join(renderDir,`slide-${String(i+1).padStart(2,'0')}.png`),new Uint8Array(await png.arrayBuffer()));
 console.log('Rendered',i+1);
}
const candidatePath=path.join(build,'noisewatch-draft-v2.pptx');
if(!process.argv.includes('--validate-only'))await(await PresentationFile.exportPptx(p)).save(candidatePath);
const {finalizePresentation}=await import(pathToFileURL(path.join(skill,'container_tools/artifact_tool_utils.mjs')).href);
const tables=[3,4,5,7,10];
const finalPath=path.join(out,'NoiseWatch-Do-an-IoT.pptx');
const result=await finalizePresentation({
 workspaceDir:root,candidatePath,finalPath,
 pythonExecutable:path.join(runtime,'python/python.exe'),
 integrityValidatorPath:path.join(skill,'container_tools/inspect_presentation_package_integrity.py'),
 layoutValidatorPath:path.join(skill,'container_tools/inspect_presentation_layout_geometry.py'),
 explicitTotalSlideCount:15,
 layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry','--validate-heading-fit',...tables.flatMap(i=>['--require-native-table-slide',String(i)])],
 requiredNativeTableOwnerSlides:tables,requiredNativeChartOwnerSlides:[],
 fontPolicy:{basis:'design',families:['Arial']},
 verifyArtifactToolImport:true,
 receiptPath:path.join(build,'presentation-validation-final.json'),
});
console.log(JSON.stringify(result,null,2));
