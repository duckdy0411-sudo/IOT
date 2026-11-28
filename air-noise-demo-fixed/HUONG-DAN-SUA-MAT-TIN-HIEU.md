# AIRWATCH - Khắc phục cảnh báo mất tín hiệu sớm

## Thay đổi trong bản này
- `website/app.js`: tăng thời gian chờ tín hiệu mỗi trạm từ 15 giây lên 60 giây (phù hợp Wokwi chạy chậm).
- Ghi nhật ký trong F12 Console khi nhận bản tin, đăng ký MQTT topic, kết nối lại, hoặc gặp lỗi.
- Mỗi trạm vẫn có mã N01–N04 và dữ liệu độc lập.
- Không giả lập bản tin để giữ trạng thái Online; nếu không nhận bản tin trong 60 giây, trạm vẫn báo Mất tín hiệu.

## Cách chạy
1. Giải nén ZIP; mở `4-tram-wokwi/N01` trong VS Code, Build và Start Simulator.
2. Mở lần lượt N02, N03, N04 trong **cửa sổ VS Code riêng**, Build và Start Simulator; không đóng các trạm đang chạy.
3. Mở `website/index.html` bằng Live Server. Nhấn `Kết nối ESP32 / MQTT`, mã nhóm `nhom-iot-demo-7381`, chọn `Kết nối cả 4 trạm`.
4. Mở F12 > Console: tìm `[AIRWATCH] N01: nhận bản tin...` (và N02, N03, N04).
5. Nếu bản tin không tăng, kiểm tra Terminal Wokwi có còn `Published:` không.

## Lưu ý
- Đây là bản vá cho tình trạng báo mất tín hiệu quá sớm và khả năng chẩn đoán; không bảo đảm khắc phục mọi gián đoạn của broker.hivemq.com hoặc mạng Internet.
- Wokwi chạy chậm hơn thời gian thực, vì vậy khoảng gửi 5 giây theo `millis()` có thể dài hơn 5 giây thực.
- Nếu cả 4 trạm đều không có log nhận bản tin, kiểm tra kết nối broker/WebSocket và mã nhóm.
- Nếu chỉ một trạm ngừng nhận, kiểm tra cửa sổ Wokwi của trạm đó.
- Không xem trạng thái cảnh báo ô nhiễm là trạng thái kết nối.
