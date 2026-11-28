# Ba chế độ demo NoiseWatch

Chạy `npm start`, mở ba chế độ bằng các liên kết trên đầu trang:

- **http://localhost:8000/mic**: thu tín hiệu thực từ mic laptop bằng quyền trình duyệt. Hiển thị RMS dBFS tương đối; đạt/vượt ngưỡng đặt liên tục 5 giây thì có cảnh báo trên web và tiếng bíp dài 5 giây, nghỉ 1 giây rồi nhắc lại. Không dùng giá trị dBFS như dBA đã hiệu chuẩn. Dữ liệu mức đo và lịch sử được giữ trong bộ nhớ tab, tách riêng theo N01–N04; xuất CSV trước khi đóng/tải lại nếu muốn lưu. Không ghi hoặc upload âm thanh, không gửi Telegram hoặc điều khiển ESP32.

- **http://localhost:8000/demo**: mô phỏng ngay trong trình duyệt, không cần ESP32/Wokwi. Chọn N01–N04, kéo dB hoặc nhập số; đèn/còi và sự cố độc lập theo trạm. Bấm bật âm thanh để nghe còi demo. Có kịch bản tự động xanh → đỏ → xanh và tải CSV các mẫu đang hiển thị. Demo không gửi Telegram, không ghi vào dữ liệu thiết bị. Đóng/tải lại trang sẽ đặt lại demo. Giữ trang hoạt động để thử thời gian 15 giây; trình duyệt có thể giảm tốc bộ đếm khi chạy nền.
- **http://localhost:8000/**: ESP32 Wokwi bốn tầng IoT hiện có, điều khiển MQTT/ACK, Telegram, lịch sử và phiếu PDF như trước.

## Cách thử Mic laptop

1. Mở `/mic` bằng Chrome/Edge trên `localhost` hoặc HTTPS. Bấm **Bật mic** rồi cho phép truy cập micro. Trang không tự bật mic khi vừa mở.
2. Theo dõi mức nền. Ví dụ nền khoảng −50 dBFS thì có thể thử mốc −40 dBFS; số ít âm hơn là tín hiệu lớn hơn. Ngưỡng mặc định −25 chỉ là giá trị thử, phụ thuộc micro và gain máy.
3. Nhập ngưỡng rồi **Áp dụng ngưỡng**. Nói bình thường và quan sát bộ đếm. Chỉ phát cảnh báo khi chuỗi mẫu đạt/vượt ngưỡng đủ 5 giây. Xuống dưới ngưỡng thì bắt đầu đếm lại; một đợt chỉ ghi một sự cố, bíp dài 5 giây, nghỉ 1 giây rồi nhắc lại.
4. **Dừng mic**, đổi trạm hoặc rời tab sẽ giải phóng micro. Nếu quyền đang chờ mà đã dừng, stream được cấp muộn cũng bị đóng. Gián đoạn dài hơn 1 giây ngắt chuỗi giữ ngưỡng, tránh tính thời gian chưa có mẫu.
5. Dùng **Tải CSV** để lưu các mức RMS, ngưỡng, thời gian vượt và trạng thái cảnh báo; không có dữ liệu âm thanh thô trong file. Tối đa 180 mẫu và 50 cảnh báo mỗi trạm trong tab.

Một mic laptop không thể đại diện bốn vị trí thực đồng thời. N01–N04 ở trang mic là nhãn gắn các phiên đo; không tự tạo số cho trạm chưa thu. Thu qua Web Audio RMS chưa có trọng số A hoặc hiệu chuẩn SPL. Các bộ lọc tiếng nói được yêu cầu tắt khi trình duyệt hỗ trợ; gain/processing của thiết bị vẫn có thể ảnh hưởng kết quả.

Kiểm thử: `npm test` kiểm tra RMS, biên 5 giây, ngắt chuỗi và giải phóng mic; `node tools/verify-mic.cjs` cần Chrome và `playwright-core` (hoặc `PLAYWRIGHT_MODULE` như README). Bài Chrome dùng file âm thanh tổng hợp và thiết bị mic giả của Chrome, không thu mic vật lý của người dùng. Minh chứng ở `data/verification/mic-review.json` và `output/mic-review/`.

Tham khảo API: [getUserMedia và quyền micro](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia), [getFloatTimeDomainData](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode/getFloatTimeDomainData).


## Kiểm tra khi web đỏ nhưng không nghe bíp

Bật mic, bấm **Thử loa**. Kiểm tra ô phát tiếng bíp, âm lượng Windows, tab trình duyệt và đầu ra loa/tai nghe. Nếu có báo lỗi phát âm, dừng và bật mic lại. Nhấn Ctrl+F5 sau khi cập nhật code.

Mục Thiết bị thực tế đã bỏ khỏi bài demo. Đường dẫn /real cũ chuyển về /demo.
