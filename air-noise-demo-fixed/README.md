# NoiseWatch bốn trạm giám sát tiếng ồn

Đồ án IoT mô phỏng tiếng ồn tại bốn khu vực, với nguồn gây ồn và mốc tham chiếu riêng cho từng trạm. ESP32 đọc input, gửi MQTT; middleware Node.js phân loại, điều khiển, lưu sự kiện; web hiển thị và gửi lệnh có ACK. Mỗi trạm có số đo, giỏ lệnh, trạng thái còi, biểu đồ và lịch sử riêng.

## Chạy nhanh

Web có ba chế độ trên thanh đầu trang: **Mic laptop** (`/mic`, thu âm thanh và cảnh báo sau 5 giây), **Demo trên web** (`/demo`, chạy ngay không cần Wokwi) và **ESP32 Wokwi** (`/`, mô phỏng IoT bốn tầng). Đồ án hiện làm demo, chưa có bộ đo ESP32 vật lý. Mục Thiết bị thực tế đã bỏ khỏi giao diện; URL `/real` cũ chuyển sang `/demo`. Hướng dẫn: [WEB-MODES.md](WEB-MODES.md). Mic laptop hiển thị dBFS tương đối, chưa hiệu chuẩn sang dBA.

Để thử mic: chạy `npm start`, mở **http://localhost:8000/mic**, chọn trạm rồi bấm **Bật mic** và cấp quyền. Bấm **Thử loa** để kiểm tra tiếng bíp trước. Đặt ngưỡng −90…0 dBFS và bấm **Áp dụng ngưỡng**. Khi RMS đạt/vượt ngưỡng liên tục 5 giây, web báo đỏ và phát tiếng bíp dài 5 giây, nghỉ 1 giây rồi nhắc lại nếu tùy chọn âm thanh bật. Xuống dưới ngưỡng hoặc Dừng mic sẽ ngừng nhắc lại. Có thông báo khi không phát được âm báo; lỗi phát âm không làm dừng thu mic. Nếu web báo đã phát nhưng chưa nghe, kiểm tra âm lượng, tab bị tắt tiếng và thiết bị loa/tai nghe của Windows. Một mic chỉ đo tại laptop; đổi trạm hoặc rời tab sẽ dừng thu. Trang không lưu/gửi bản ghi tiếng nói, chỉ xuất CSV các mức đo. Mic không điều khiển ESP32 hoặc Telegram; Wokwi/MQTT giữ quy tắc 15 giây riêng.

Đã có cảnh báo Telegram cá nhân khi đỏ liên tục 15 giây, tin phục hồi, bảng trạng thái gửi và phiếu sự cố In/PDF. Làm theo [TELEGRAM.md](TELEGRAM.md) để cấu hình bot và Chat ID trong `.env`; chưa cấu hình thì hệ thống chưa gửi tin thật.

1. Mở thư mục `air-noise-demo-fixed`. Cài Node.js **22.11 trở lên** (bản cập nhật này kiểm tra với 24.11.0) và chạy `npm ci` lần đầu.
2. Mở `Mo-Airwatch.vbs` hoặc chạy `npm start`, mở http://localhost:8000. Middleware phải chạy cùng dashboard; Live Server và Python http.server không cung cấp API cần thiết.
3. Trong VS Code, mở từng thư mục `4-tram-wokwi/N01`, `N02`, `N03`, `N04` bằng cửa sổ riêng. Nhấn F1 → **Wokwi: Start Simulator** ở mỗi cửa sổ. Bản đóng gói có firmware build sẵn trong `firmware/`; cần extension Wokwi và license hợp lệ.
4. Dashboard có bốn thẻ trạm. Trạm nào chưa chạy sẽ ghi rõ chưa chạy/mất tín hiệu, không tự tạo dữ liệu giả cho trạm đó.
   Dùng ô **Chọn trạm** ở đầu trang hoặc bấm thẻ N01–N04. Có thể chuyển trạm khi thiết bị offline, API chưa trả về hoặc đang chờ lệnh; chỉ cho điều khiển khi trạm có dữ liệu và MQTT sẵn sàng. URL lưu trạm đang chọn, ví dụ `http://localhost:8000/?node=N03`; tải lại trang hoặc chuyển chế độ bằng thanh đầu trang vẫn giữ N03. Thẻ trạm giữ nguyên khi cập nhật để thao tác chuột/bàn phím không bị gián đoạn.
5. Chọn trạm rồi kéo dB hoặc nhập số: tự cập nhật, không có nút Áp dụng. LED/còi/OLED trên đúng ESP32 phản ứng; bảng lệnh cho biết đã nhận ACK hay chưa. Có nút quay lại biến trở.

Có thể chạy `start-four-stations.ps1` để mở dashboard và bốn cửa sổ VS Code; vẫn cần chọn Start Simulator từng cửa sổ. Không chạy hai phiên cùng một ID, ví dụ root N01 cùng `4-tram-wokwi/N01`. Không chạy thiết bị giả phần mềm cùng ID với Wokwi.

## Bốn vị trí

| ID | Vị trí mô phỏng | Nguồn tiếng ồn |
|---|---|---|
| N01 | Khu vực tuyến đường | Giao thông đường bộ |
| N02 | Khu vực dân cư | Máy móc/thiết bị mục 1.3.3.1 tác động vùng B |
| N03 | Khu vực trường học | Máy móc/thiết bị mục 1.3.3.1 tác động vùng A |
| N04 | Khu vực bệnh viện | Máy móc/thiết bị mục 1.3.3.1 tác động vùng A |

Kịch bản đã chọn: N01 giám sát giao thông đường bộ tác động vùng A/B/C; N02–N04 giám sát nguồn máy móc/thiết bị thuộc mục 1.3.3.1. Trường học và bệnh viện là vùng A, nhà ở là vùng B. Cấu hình chung ở `website/noise-policy.js`, dùng cho browser/server và sinh cấu hình firmware khi chạy `npm run sync:stations`.

## Kiến trúc

| Tầng | Thành phần | Xử lý |
|---|---|---|
| Sensing | ESP32, biến trở GPIO33, OLED, LED, buzzer | Đọc input mỗi giây, điều khiển đầu ra, dự phòng cục bộ |
| Network | Wi-Fi và MQTT HiveMQ | Số đo lên mỗi 2 giây mô phỏng; lệnh xuống, ACK lên |
| Middleware | `middleware/server.cjs`, `fleet.cjs`, `engine.cjs` | Tách trạm, ngưỡng giờ Việt Nam, tự động hóa, lưu log và trạng thái |
| Application | `website/station.html`, `station.js` | Chọn trạm, chỉnh dB, biểu đồ, tắt còi, lịch sử và CSV |

Node.js là automation engine tương đương; không bắt buộc cài thêm Node-RED. Đóng trình duyệt không dừng xử lý middleware.

## Ngưỡng và quy tắc

Nguồn chính thức: [Thông tư 01/2025/TT-BNNMT và QCVN 26:2025/BNNMT trong Công báo](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2025/5/44899/56350-1-2025713-71401-2025-tt-bnnmt.pdf), hiệu lực 14/11/2025. Một số cơ sở đủ điều kiện chuyển tiếp được tiếp tục dùng quy chuẩn cũ đến hết 31/12/2026; đồ án này chủ động tham chiếu bản 2025.

Các khoảng giờ dưới đây tính theo giờ Việt Nam, lấy đầu khoảng và không lấy cuối khoảng:

- N01, Bảng 5, giao thông đường bộ tác động vùng A/B/C: 68 dBA từ 06–22h, 58 dBA từ 22–06h.
- N02, mốc cơ sở Bảng 1, vùng B: 55 dBA từ 06–18h, 50 dBA từ 18–22h, 45 dBA từ 22–06h.
- N03/N04, mốc cơ sở Bảng 1, vùng A: 50 dBA từ 06–18h, 45 dBA từ 18–22h, 40 dBA từ 22–06h.

N02–N04 giả định nguồn thuộc danh mục tại mục 1.3.3.1/Phụ lục. Đây là mốc cơ sở dùng cảnh báo vận hành demo, chưa tính hiệu chỉnh thời gian phát ồn ở Bảng 2, hiệu chỉnh nền hoặc phép đo Leq,T. Quy chuẩn yêu cầu phép đo tối thiểu 15 phút và thiết bị đo phù hợp, được kiểm định/hiệu chuẩn khi đánh giá tuân thủ. Wokwi chỉ có dB* giả lập; mic laptop có RMS dBFS chưa hiệu chuẩn nên dùng ngưỡng riêng, không chuyển trực tiếp các số dBA vào ô dBFS. Các quy tắc giữ 15 giây của IoT và 5 giây của mic là lựa chọn demo, không phải thời gian đo pháp lý.

| Màu | Input mô phỏng | Đầu ra |
|---|---|---|
| Xanh | < L−5 | LED xanh, không còi |
| Vàng | L−5 đến L | LED vàng, còi 1400 Hz trong 150 ms mỗi 1,5 giây |
| Đỏ | > L | LED đỏ, còi 2400 Hz trong 150 ms mỗi 350 ms |

Khoảng vàng 5 dB và các bộ đếm dưới đây là lựa chọn vận hành của đồ án.

- Vượt L kéo dài ít nhất 15 giây theo chuỗi mẫu nhận được → mở sự kiện; ghi đỉnh từ đầu chuỗi vượt, không chỉ từ lúc mở phiếu.
- Về vùng xanh liên tục 15 giây → ghi phục hồi. Vàng không tính là phục hồi.
- Hơn 30 giây không có dữ liệu → offline; chuỗi vượt/phục hồi bị ngắt, không tính thời gian mất dữ liệu như thể đã đo được.
- Lệnh không có ACK sau 10 giây → timeout. UI chỉ ghi đã thực thi khi ACK đúng ID/trạm.
- Middleware làm mới điều khiển mỗi 10 giây. Sau 20 giây mô phỏng không nhận điều khiển, ESP32 dùng ngưỡng cục bộ.
- Tắt còi 60 giây theo đồng hồ ESP32, LED và sự kiện vẫn hoạt động. Hết hạn tự cho phép còi lại.

ESP32 chạy 80 MHz để giảm tải mô phỏng. Nếu máy chạy chậm, thời gian Wokwi có thể chậm hơn giờ thật; ACK hoặc trạng thái mute có thể đến muộn. Khi trình diễn nên tắt ứng dụng nặng, chạy từng trạm nếu máy không đủ tài nguyên. Không xem các bộ đếm ngắn của đồ án là thời gian đo Leq,T chính thức.

## MQTT và API

Broker mặc định: `broker.hivemq.com:1883`. Group: `nhom-iot-demo-7381`; sửa `GROUP_ID` trong firmware và biến môi trường `MQTT_GROUP` cho middleware cho giống nhau khi cần nhóm riêng.

| Topic | Chiều |
|---|---|
| `iot/<group>/airnoise/<node>/data` | ESP32 → middleware |
| `iot/<group>/airnoise/<node>/command` | Middleware → ESP32 |
| `iot/<group>/airnoise/<node>/ack` | ESP32 → middleware |

`<node>` chỉ N01–N04. Middleware từ chối ID payload khác topic. Lệnh không retain. Firmware nhớ 12 ID lệnh gần nhất để chống thực thi lặp; có dự phòng khi mất middleware. Broker public phù hợp demo, chưa có xác thực/phân quyền cho triển khai thật.

```json
{"node":"N03","noise":75,"simulated":true,"inputSource":"web","muted":false,"appliedLevel":2,"controlSource":"middleware"}
```

```json
{"node":"N03","id":"unique-id","action":"mute","seconds":60}
```

```json
{"node":"N03","id":"unique-id","status":"applied","muted":true}
```

- `GET /api/state?node=N03`: chi tiết N03, tổng quan cả bốn trạm, sự kiện riêng N03.
- `POST /api/command`: JSON có `node` và `action`. Hỗ trợ `mute`, `unmute`, `sync_alert`, `set_noise` (30–110), `use_sensor`.
- `GET /api/export.csv?node=N03`: mẫu CSV trạm N03; bỏ `node` để tải cả bốn, có cột node.
- `GET /api/export`: toàn bộ mẫu JSONL.
- `GET /api/incidents.csv?node=N03`: CSV sự cố của N03; bỏ `node` để tải cả bốn. Có mốc, đỉnh, thời điểm bắt đầu/phục hồi và cờ gián đoạn.

## Lưu trữ và khởi động lại

`data/samples.jsonl` và `events.jsonl` ghi nối tiếp số đo/sự kiện, mỗi dòng có node. `data/state.json` giữ mẫu mới nhất, 180 điểm biểu đồ mỗi trạm và sự kiện đang mở. Khởi động lại middleware khôi phục các dữ liệu này nhưng đánh dấu offline đến khi nhận mẫu mới; không tự cộng thời gian gián đoạn vào chuỗi đo liên tục. Dashboard nạp 300 sự kiện gần nhất trong bộ nhớ, lọc theo trạm; file log vẫn giữ lịch sử cũ. Chưa có chức năng xoay log tự động.

`data/incidents.jsonl` giữ riêng lịch sử sự cố, không bị đẩy mất bởi nhiều lệnh điều khiển trong cửa sổ 300 sự kiện. Lần đầu hệ thống nhập sự cố từ log cũ; các lần sau dùng journal riêng. Bảng sự cố hiển thị tối đa 100 mục gần nhất của trạm, CSV xuất toàn bộ mục đã lưu. Mục lịch sử chưa có kết quả cuối và không còn được trạm theo dõi được ghi rõ chưa có kết quả cuối.

Kênh thiết bị thực tế cũng nạp lại tối đa 300 sự kiện gần nhất từ `data/real/events.jsonl` sau restart, lọc riêng theo trạm. Dòng JSON hỏng được bỏ qua; việc đọc lại lịch sử không gửi lại thông báo Telegram. Nếu `data/telegram-outbox.json` hỏng JSON hoặc sai cấu trúc, middleware giữ nguyên nội dung trong file `.corrupt-*` cạnh đó, ghi cảnh báo và khởi tạo hàng đợi trống. Tin cũ trong bản sao cần được kiểm tra, khôi phục thủ công; hệ thống không tự gửi lại chúng.

Nếu sự cố đang mở rồi trạm mất tín hiệu hoặc middleware khởi động lại, sự cố được đánh dấu gián đoạn. Khi phục hồi, thời gian sự kiện để trống thay vì cộng cả khoảng không có số đo. Dữ liệu từ thiết bị giả Node.js cũng được ghi nhãn riêng trên dashboard; không dùng nó như bằng chứng đã chạy ESP32/Wokwi.

## Sửa và build firmware

Nguồn chính: `src/main.cpp`; macro `AIR_NODE_ID` xác định ID khi build root. `sketch.ino` và nguồn từng thư mục trạm được đồng bộ bằng script, không cần sửa tay bốn bản.

```powershell
npm run sync:stations
pio run -e n01 -e n02 -e n03 -e n04
npm run sync:stations
```

Lần sync thứ hai chép `.bin/.elf` đã build sang `4-tram-wokwi/<node>/firmware/`. Nếu build trong từng thư mục trạm, `copy-firmware.py` tự xuất firmware sang đường dẫn Wokwi sau build. Root `wokwi.toml` dùng build root N01; muốn chạy sẵn thì mở thư mục trạm có firmware.

## Kiểm tra và demo

### MQTT đưa số đo và cảnh báo lên web như thế nào?

ESP32 publish `iot/<group>/airnoise/<node>/data` khoảng 2 giây/lần và gửi thêm khi đổi mức LED hoặc trạng thái mute. Server subscribe data và ack, lưu mẫu, xử lý cảnh báo rồi cung cấp `/api/state` cho web tự đọc mỗi giây. Web gửi lệnh qua server tới topic command; ESP32 trả ack theo ID lệnh. Trang Mic laptop và Demo trên web chạy riêng, không phát dữ liệu vào luồng ESP32.

Trên trang ESP32 Wokwi có bảng **Kết nối MQTT và ESP32** (broker, topic và số gói nhận trong phiên server), bảng **Mẫu ESP32 nhận gần nhất** (20 mẫu) và **Lịch sử sự kiện**. Mỗi mẫu hợp lệ server nhận được lưu vào `data/samples.jsonl`. Đổi mức xanh/vàng/đỏ, đổi đầu ra/mute/input, online/offline, đặt lại uptime, lệnh và ACK lưu vào `data/events.jsonl`. Đỏ ngắn vẫn có nhật ký đổi mức; đỏ đủ 15 giây mới mở sự cố kéo dài, xanh ổn định 15 giây mới phục hồi. Sự cố lưu riêng trong `data/incidents.jsonl`. Có CSV số đo, CSV sự cố và `/api/events.csv?node=N03` để tải toàn bộ nhật ký của trạm, vượt ngoài cửa sổ hiển thị trên web.

Nếu broker đã kết nối nhưng số gói bằng 0, cần chạy đúng simulator trong thư mục `4-tram-wokwi/N01` đến `N04`, kiểm tra Serial có `MQTT connected` và `DATA`, cùng broker/group/node với server. Mở web không tự chạy ESP32. Số đo cũ khi offline được đánh dấu rõ. Khi server hoặc mạng ngừng, dữ liệu chưa truyền tới server không được gửi bù bởi firmware hiện tại; nhật ký không tự tạo số đo cho khoảng mất tín hiệu.

Sau khi cập nhật code, bấm đúp **Khoi-dong-lai-NoiseWatch.vbs** để thay bản server cũ đang chạy ẩn, hoặc chạy `./start-dashboard.ps1 -Restart` trong PowerShell. Công cụ chỉ dừng tiến trình Node có API bốn trạm NoiseWatch và lệnh server phù hợp, rồi mở lại web. Sau đó Ctrl+F5, chạy Wokwi và thử đỏ/xanh. Dữ liệu đã lưu vẫn còn.

`node tests/mqtt-observability.cjs` kiểm thử luồng MQTT, ghi mẫu/cảnh báo, mute/ACK, CSV và khôi phục sau restart bằng thiết bị phần mềm trong nhóm riêng, tắt Telegram. Báo cáo ở `data/verification/mqtt-observability.json`; không dùng báo cáo này làm bằng chứng đã chạy Wokwi/ESP32 thật.

`npm test`: kiểm tra logic, biên giờ/màu, peak, timeout, dữ liệu lỗi, chọn trạm và không gửi nhầm thanh kéo. `npm run test:mqtt`: bốn thiết bị giả bằng phần mềm qua broker thật, kiểm tra định tuyến/ACK/CSV/khôi phục sau restart; không thay thế Wokwi.

`node tools/verify-wokwi.cjs`: bài N01 cần Wokwi N01 đang chạy, điều khiển có thể thay đổi mức đo/còi; không chạy trong lúc người khác trình diễn. Bài này kiểm tra timer 60 giây của ESP32, vì Wokwi chậm có thể cần đợi lâu.

Kịch bản trình diễn: chạy bốn trạm → chọn N01 xanh, N02 vàng, N03 đỏ, N04 xanh → chứng minh chỉnh N03 không đổi N01/N02/N04 → giữ đỏ để mở sự kiện → tắt còi và xem ACK → hết mute → đưa xanh để phục hồi → dừng một trạm và quan sát riêng trạm đó offline → chạy lại → tải CSV. Khi dùng biến trở cần bấm quay lại biến trở trước.

Kết quả từng đợt được ghi rõ trong `TEST-REPORT.md`; không coi kết quả kiểm thử cũ của N01 là bằng chứng đã thử mọi kịch bản trên bốn phiên cùng lúc. Các file `README-4-stations.md`, `diagram-legacy.json` và `src/main-legacy.txt` là bản cũ để đối chiếu, không phải đường chạy chính.

### Kiểm tra giao diện bằng Chrome và đóng gói lại

`tools/verify-browser.cjs` chạy Chrome headless với server, group MQTT và dữ liệu thử riêng; Telegram tắt. Script kiểm tra ba chế độ ở desktop và viewport 390/320 px, demo mở/phục hồi sự cố, tải CSV và in HTML thành PDF. Trạng thái online/ACK trên giao diện Wokwi dùng fixture được ghi rõ trong báo cáo, không điều khiển ESP32 thật. Cần Chrome đã cài và module `playwright-core` tùy chọn:

```powershell
npm install --no-save --package-lock=false playwright-core
node tools/verify-browser.cjs
```

Có thể đặt `PLAYWRIGHT_MODULE` trỏ tới entry point của `playwright-core` đã cài ngoài project. Báo cáo nằm ở `data/verification/browser-review.json`, ảnh, CSV và PDF ở `output/browser-review/`. Viewport mobile là giả lập trong Chrome, chưa phải thử trên điện thoại thật.

Sau khi sửa code, tạo ZIP ứng viên riêng, thử cài sạch, rồi mới tạo ZIP cuối. Script kiểm tra số test thực tế thay vì cố định 23 test; ZIP cuối phải khớp mã runtime đã kiểm tra:

```powershell
python tools/package-release.py --candidate
node tools/verify-release.cjs --candidate
python tools/package-release.py
```
