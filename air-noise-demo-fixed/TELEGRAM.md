# Nhận cảnh báo bằng tin nhắn riêng

1. Trong Telegram, mở **@BotFather**, nhập `/newbot` và tạo bot riêng cho đồ án. BotFather trả về token. Giữ token trên máy của bạn, không gửi lên GitHub hoặc chụp trong video demo.
2. Sao chép `.env.example` thành `.env` ở thư mục gốc. Điền token vào `TELEGRAM_BOT_TOKEN`.
3. Mở cuộc trò chuyện với bot vừa tạo, bấm **Start** và nhắn `hello`.
4. Tại thư mục dự án, chạy `npm run telegram:chats`. Lệnh chỉ đọc các tin nhắn bot nhận được, không gửi tin. Chọn Chat ID ứng với chính bạn, điền vào `TELEGRAM_CHAT_ID` trong `.env` (số dương, tin nhắn riêng).
5. Khởi động lại middleware: dừng cửa sổ/server Node.js đang chạy, rồi chạy `npm start`. Truy cập http://localhost:8000, phần **Thông báo Telegram cá nhân** phải báo đã cấu hình.

## Demo với thầy

Sau khi cấu hình và khởi động lại middleware, giữ Wokwi N01 đang chạy rồi dùng `npm run verify:telegram` để kiểm tra riêng cảnh báo đỏ và phục hồi. Lệnh tạo sự cố thử trên N01 và gửi hai tin thật tới chat đã cấu hình, lưu kết quả trong `data/verification/telegram-n01-*.json`. API báo gửi thành công vẫn cần đối chiếu với tin hiển thị trên điện thoại.

- Chạy trạm Wokwi, chọn đúng trạm trên web, đặt **Đỏ · L+7**. Khi middleware nhận mẫu đỏ liên tục ít nhất 15 giây, hệ thống mở sự cố, lưu lịch sử và xếp hàng gửi cảnh báo Telegram. Còi/đèn đỏ hoạt động ngay theo mức đo.
- Tin nhắn có mã trạm, mã sự cố, giờ Việt Nam, đỉnh dB* và mốc tham chiếu. Mỗi sự cố gửi một cảnh báo mở, không gửi lại theo từng mẫu.
- Đặt 40 dB*. Sau ít nhất 15 giây mẫu xanh liên tục, hệ thống ghi và gửi phục hồi.
- Bảng Telegram cho biết đang chờ, đã gửi hoặc lỗi. Lỗi mạng được thử lại với thời gian chờ tăng dần; lỗi 400/401/403 dừng để kiểm tra cấu hình. Việc đo và điều khiển vẫn hoạt động khi Telegram lỗi.
- Bảng sự cố có nút **In / PDF** cho từng sự cố. Bấm, sau đó chọn **In / Lưu PDF** và chọn máy in **Save as PDF / Microsoft Print to PDF**. Có thể tải CSV của trạm hoặc cả bốn trạm.

Hàng đợi gửi lưu trong `data/telegram-outbox.json`, tiếp tục thử lại sau khi khởi động lại. Không gửi bù các sự cố xảy ra khi chưa cấu hình bot. Trường hợp Telegram đã nhận tin nhưng kết nối đứt trước khi phản hồi, một lần thử lại có thể tạo tin trùng; Bot API không cung cấp khóa idempotency cho sendMessage. Không sửa đích nhận khi còn hàng đợi của người nhận cũ.

Nếu file hàng đợi bị cắt dở hoặc sai cấu trúc, server lưu nguyên file thành `telegram-outbox.json.corrupt-<mốc thời gian>-<mã riêng>` rồi tiếp tục chạy với hàng đợi trống. Console ghi cảnh báo chung, không in nội dung tin hay token. Thông báo mới vẫn được xử lý; thông báo cũ trong bản sao chưa được gửi tiếp. Giữ bản sao để kiểm tra và khôi phục thủ công, tránh tự gửi lại những tin có thể đã nhận.

`.env` bị loại khỏi Git và ZIP phát hành; chỉ `.env.example` được đóng gói. Không trả token qua API/dashboard hoặc ghi vào nhật ký lỗi. Hệ thống không đưa token vào trang web.

Dữ liệu hiện là mô phỏng Wokwi, chưa hiệu chuẩn. Phiếu và thông báo không phải kết quả quan trắc hay kết luận vi phạm.

Tài liệu chính thức: [Tạo bot](https://core.telegram.org/bots/tutorial#obtain-your-bot-token), [sendMessage](https://core.telegram.org/bots/api#sendmessage), [getUpdates](https://core.telegram.org/bots/api#getupdates).
