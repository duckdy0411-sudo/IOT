# Trạm đo ô nhiễm tiếng ồn — NoiseWatch (Wokwi)

Tiếng ồn là thông số chính: cảnh báo firmware theo mốc tham chiếu của trạm và giờ Việt Nam; dashboard tạo phiếu sau 3 bản tin vượt ngưỡng và ghi phục hồi sau 3 bản tin bình thường. Ba màu là quy tắc vận hành của dự án, không phải ba mức phân loại do quy chuẩn quy định. dB* là giá trị mô phỏng từ biến trở, chưa hiệu chuẩn. PM2.5, CO₂, nhiệt độ và độ ẩm là thông tin phụ.

Bộ mã gồm mạch ESP32 mô phỏng, firmware MQTT và dashboard website hỗ trợ 4 điểm giám sát.

## Chạy bằng Wokwi trong VS Code

1. Ở bảng Wokwi đang mở, bấm **Request a New Wokwi License**. Trình duyệt sẽ mở trang Wokwi; đăng nhập/tạo tài khoản miễn phí, bấm **GET YOUR LICENSE**, rồi xác nhận gửi license về VS Code.
2. Trong VS Code chọn **File → Open Folder…**, mở thư mục `C:\KhoaChanh\IOT\air-noise-demo`.
3. Cài extension **PlatformIO IDE** nếu VS Code chưa có. Mở `platformio.ini`; PlatformIO sẽ tải toolchain và các thư viện ở lần build đầu.
4. Chọn biểu tượng PlatformIO hình đầu kiến, vào **Project Tasks → esp32dev → General → Build**. Chờ terminal báo `SUCCESS`.
5. Mở `diagram.json` để xem mạch; sau đó nhấn `F1`, chạy **Wokwi: Start Simulator**. Mô phỏng dùng firmware đã build, nên build trước mỗi lần chạy sau khi sửa code.
6. Mở Serial Monitor trong PlatformIO để xem trạng thái WiFi/MQTT và JSON gửi mỗi 5 giây. Vặn ba biến trở; bấm DHT22 để chỉnh nhiệt độ/độ ẩm.

Trong VS Code, Wokwi yêu cầu build firmware riêng trước khi chạy mô phỏng. Tệp `wokwi.toml` và `platformio.ini` trong thư mục đã cấu hình đường dẫn và thư viện cho project ESP32 này.

## Chạy website, không cần Terminal

Mở `Mo-Airwatch.vbs` trong File Explorer để tự khởi chạy server ẩn và mở trang `http://localhost:8000` trong trình duyệt, không bật cửa sổ Terminal. Script cần Python; project đã tìm thấy Python đi kèm PlatformIO trên máy này. Nếu chỉ muốn xem mô phỏng giao diện, có thể mở `website/index.html` trực tiếp trong Chrome/Edge, không cần server.

- Kéo thanh PM2.5, CO₂, tiếng ồn hoặc chọn các kịch bản **Không khí tốt / Bụi cao / Ồn đô thị / Ô nhiễm tổng hợp**.
- Nút **Tạm dừng** và **Tải báo cáo CSV** hỗ trợ lúc thuyết trình.
- Chế độ website mô phỏng cả 4 trạm độc lập. Khi dùng MQTT, website nghe wildcard cho cả N01–N04; cần có node gửi tin cho mỗi ID mới thấy dữ liệu thật ở trạm đó.

Website dùng canvas và JavaScript thuần để vẽ đồ thị, nên chế độ trình diễn vẫn chạy nếu offline. Thư viện MQTT chỉ được dùng khi kết nối chế độ trực tiếp.

## Phạm vi và phần còn thiếu của đồ án

- Mạch hiện giả lập PM2.5, CO₂ và tiếng ồn bằng biến trở. Đây là mô hình luồng IoT để demo, không đo môi trường thật.
- AQI dùng breakpoint PM2.5 kiểu EPA để minh họa. Nhóm cần thống nhất bảng/chỉ số theo yêu cầu giảng viên và nêu nguồn trong báo cáo; phép tính tức thời ở demo không thay thế trung bình thời gian quan trắc.
- Độ ồn không được hiệu chuẩn thành dB(A). Ghi trong báo cáo là giá trị tương đối.
- Website lưu lịch sử trong phiên trình duyệt, không có database/cloud lâu dài. Muốn lưu bền cần bổ sung backend/database (ví dụ Node-RED + InfluxDB).
- HiveMQ public broker tiện cho demo nhưng không có tính riêng tư/xác thực theo cấu hình này; không gửi dữ liệu nhạy cảm.
- Nên đưa sơ đồ kiến trúc, sơ đồ chân, payload MQTT, kết quả thử các kịch bản và giới hạn mô phỏng vào báo cáo/slide.

## Bốn điểm giám sát và xử lý sự cố

| Mã | Khu vực | Gợi ý mục tiêu |
|---|---|---|
| N01 | Tuyến đường | Theo dõi bụi, tiếng ồn và biến động theo giờ giao thông |
| N02 | Khu dân cư | Theo dõi chất lượng không khí và tiếng ồn nền |
| N03 | Trường học | Theo dõi giờ đến/trả học sinh và giờ học |
| N04 | Bệnh viện | Theo dõi khu vực nhạy cảm, ưu tiên cảnh báo tiếng ồn |

Trên website, các trạm mô phỏng có dữ liệu riêng. Chọn thẻ trạm để xem số đo; các thanh trượt và preset tác động lên trạm đang chọn. Khi vượt ngưỡng trong 3 bản tin liên tiếp, website tự tạo phiếu có mã, địa điểm, thời gian, số đo, nguyên nhân và trạng thái. Phiếu được lưu trong trình duyệt hiện tại qua các lần tải lại trang. Dùng **In / lưu PDF** để xuất phiếu; **Tải dữ liệu CSV** xuất chuỗi mẫu cả bốn trạm.

Phiếu này chỉ là bản ghi/dự thảo trong dashboard, chưa gửi đến cơ quan. Muốn tự chuyển thật, cần xác định cơ quan nhận, điểm tiếp nhận được phép sử dụng (API/webhook/email chính thức), định dạng hồ sơ, tọa độ trạm, cơ chế xác thực, người/đơn vị chịu trách nhiệm, thời gian lưu và cách xác minh số liệu. Không gửi dữ liệu mô phỏng hoặc dữ liệu từ broker công khai làm kết luận chính thức.

### Cấu hình các node thật

Firmware hiện mặc định `AIR_NODE_ID = "N01"` và `AIR_SITE_NAME = "Tuyen duong"` trong `src/main.cpp`. Mỗi ESP32 vật lý cần ID duy nhất và tên vị trí tương ứng. Ví dụ node khu dân cư dùng `N02` / `Khu dan cu`; trường học `N03` / `Truong hoc`; bệnh viện `N04` / `Benh vien`. Có thể đổi hai macro đầu file và build/nạp riêng firmware cho từng bo. Topic được tạo theo dạng `iot/<GROUP_ID>/airnoise/<NODE_ID>/data`.

Một mô phỏng Wokwi hiện chỉ có một ESP32 nên nó phát một ID tại một thời điểm. Website cho phép trình diễn đủ bốn điểm ở chế độ mô phỏng; để thử MQTT nhiều node, cần chạy bốn mô phỏng/bo độc lập hoặc phát dữ liệu từ bốn thiết bị.

## Chân kết nối

| Linh kiện | ESP32 |
|---|---|
| DHT22 data | GPIO15 |
| Biến trở PM2.5 | GPIO34 |
| Biến trở CO₂ | GPIO32 |
| Biến trở tiếng ồn | GPIO33 |
| OLED SDA / SCL | GPIO21 / GPIO22 |
| LED xanh / đỏ | GPIO27 / GPIO26 |
| Buzzer | GPIO25 |

## MQTT

- Broker: `broker.hivemq.com:1883` (ESP32), WebSocket `wss://broker.hivemq.com:8884/mqtt` (website)
- Dữ liệu: `iot/<GROUP_ID>/airnoise/N01/data`
- Cảnh báo: `iot/<GROUP_ID>/airnoise/N01/alert`
- Payload JSON gồm `pm25`, `aqi`, `co2`, `noise`, `temp`, `humidity`, `alert`.

## Phạm vi mô phỏng

Wokwi không mô phỏng PMS5003, cảm biến CO₂ chuyên dụng hay micro đo âm thanh ở mạch này. Ba biến trở chỉ tạo số liệu đầu vào để minh họa luồng đọc, xử lý, cảnh báo và truyền MQTT. AQI trong firmware dùng các breakpoint EPA PM2.5 để minh họa nội suy; hãy ghi rõ chuẩn tính mà nhóm thống nhất trong báo cáo. Độ ồn là giá trị giả lập, không phải dB(A) đã hiệu chuẩn. Broker MQTT công khai không có xác thực phù hợp để demo, không dùng cho dữ liệu riêng tư.


## Mốc tham chiếu và ba màu (cập nhật)

Nguồn: [QCVN 26:2025/BNNMT](https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/5/01-bnnmt-1.pdf), Bảng 1 và Bảng 5.

| Trạm / giả định kịch bản | 06–18h | 18–22h | 22–06h |
|---|---:|---:|---:|
| N01: giao thông đường bộ tác động khu vực A/B/C, Bảng 5 | 68 | 68 | 58 |
| N02: nguồn thuộc mục 1.3.3.1 tác động khu dân cư B, Bảng 1 | 55 | 50 | 45 |
| N03/N04: nguồn thuộc mục 1.3.3.1 tác động trường học/bệnh viện A, Bảng 1 | 50 | 45 | 40 |

Các giá trị bảng gốc có đơn vị dBA. Dự án chỉ so sánh số mô phỏng dB* với mốc tham chiếu L, không đo dBA thực. Không áp dụng bảng này cho mọi nguồn ồn: loa, xây dựng, giao thông có quy định riêng; nếu trường học/bệnh viện bị tác động bởi đường bộ phải dùng Bảng 5. Bảng 1 ở đây là mốc cơ sở chưa cộng điều chỉnh thời gian phát ồn, chưa hiệu chỉnh nền.

- Xanh: số mô phỏng < L−5, không còi.
- Vàng: L−5 ≤ số mô phỏng ≤ L, còi chậm (1400 Hz, 150 ms mỗi 1,5 giây).
- Đỏ: số mô phỏng > L, còi nhanh (2400 Hz, 150 ms mỗi 350 ms).

Khoảng cảnh báo sớm 5 dB là lựa chọn của dự án. Preset tự tính theo L của trạm đang chọn: yên tĩnh L−10, gần mốc L−3, vượt mốc L+3, rất ồn L+10. Tạo phiếu sau 3 mẫu vàng/đỏ; phục hồi sau 3 mẫu xanh. Nhịp lấy mẫu firmware 5 giây, không phải phép đo Leq,T chính thức.

Firmware đồng bộ NTP, giờ UTC+7; khi chưa có giờ dùng mốc ban ngày và OLED ghi NGAY*. Payload gửi noiseLimit, timeSynced, simulated để dashboard dùng đúng mốc thiết bị. Khởi động lại firmware sau thay đổi. Trình duyệt dùng Asia/Ho_Chi_Minh.

### Để có số đo thật

Cần dữ liệu mức âm có trọng số A và hiệu chuẩn từ thiết bị đo, thời gian và phương pháp đo phù hợp; không thể đổi tên giá trị biến trở thành dBA. Quy chuẩn yêu cầu máy đo loại 1, kiểm định/hiệu chuẩn và đo tối thiểu 15 phút cho đánh giá theo quy chuẩn. Cần xử lý mức nền, nguồn ồn và phạm vi áp dụng. Còi ở cạnh micro có thể làm sai số đo, nên tách khỏi điểm đo hoặc dùng cảnh báo từ xa khi triển khai thật.

Thông tư 01/2025/TT-BNNMT có quy định chuyển tiếp cho một số cơ sở/dự án cũ đến hết 31/12/2026; đây là cấu hình tham khảo cho đồ án, không là kết luận vi phạm pháp luật. Nguồn: https://vbpl.moj.gov.vn/botainguyen/Pages/vbpq-toanvan.aspx?ItemID=177811
