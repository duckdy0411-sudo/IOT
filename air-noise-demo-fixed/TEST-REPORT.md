# Kết quả kiểm tra NoiseWatch

## Mic laptop: thu trực tiếp và cảnh báo 5 giây — 27/11/2026

- Thêm `/mic` cùng liên kết trên các chế độ. Người dùng chọn nhãn N01–N04 rồi Bật mic/cấp quyền; trang không tự mở micro hoặc tạo số đo khi chưa thu. Một mic không đại diện bốn vị trí thực đồng thời.
- Web Audio lấy mẫu PCM, bỏ DC và tính RMS dBFS; ngưỡng −90…0 dBFS chỉnh được. Cảnh báo chỉ mở khi RMS ≥ ngưỡng liên tục ít nhất 5 giây; xuống dưới ngưỡng, thay ngưỡng, dừng hoặc gap >1 giây sẽ ngắt chuỗi. Một đợt chỉ báo một lần, có banner đỏ và cặp tiếng bíp trên laptop.
- Chế độ mic không dùng mốc 68/58 dBA của Wokwi; chưa hiệu chuẩn sang dBA. Mức âm thanh thực phụ thuộc mic/gain. Không gửi âm thanh, số đo, Telegram hoặc lệnh ESP32 từ trang mic. CSV chỉ gồm mức RMS, ngưỡng, thời gian và node.
- Đổi trạm/rời tab/dừng sẽ đóng track và AudioContext. Hủy lúc đang chờ cấp quyền cũng đóng stream nếu nó đến muộn. Mẫu và sự cố giữ trong tab (180 mẫu, 50 sự cố/trạm), tải lại trang sẽ xóa bộ nhớ này.
- `npm test`: 42/42 đạt, thêm 8 bài RMS, biên 5 giây, khoảng trống, sửa ngưỡng, đóng tài nguyên, từ chối quyền và stream cấp muộn.
- `tools/verify-mic.cjs`: 12 kiểm tra Chrome đạt với thiết bị mic giả của Chrome và WAV tổng hợp yên → lớn → yên. Đi qua getUserMedia/Web Audio thật, chưa có cảnh báo trước 5 giây, sau 5 giây có đúng một banner/cặp oscillator, không báo lặp, hồi phục khi giảm mức; kiểm tra CSV, từ chối quyền, đổi trạm giải phóng stream và viewport 390/320px. Loa được mute trong bài thử; chưa thu mic vật lý hoặc nghe loa laptop thực.
- Minh chứng: `data/verification/mic-review.json`, ảnh và CSV ở `output/mic-review/`; khi đóng gói nằm ở `verification/mic-review/`. Bài giao diện cũ 23 kiểm tra vẫn đạt sau khi thêm liên kết mic.
- Gói mic được giải nén mới và kiểm tra `npm ci`: 42/42 test đạt, bốn chế độ và assets mic trả HTTP 200. Minh chứng cài sạch hiện tại ở `data/verification/release-smoke.json`.

## Chọn N01–N04 trên web — 27/11/2026

- Thêm ô **Chọn trạm** và bộ chọn dùng chung cho `/`, `/demo`, `/real`. Bốn nút được tạo ngay từ đầu, cập nhật trạng thái tại chỗ; không phụ thuộc API để xuất hiện và không bị khóa khi gửi lệnh.
- Chọn trạm cập nhật `?node=N01…N04`, thẻ đang chọn, liên kết chuyển chế độ và dữ liệu chi tiết. Chuyển trạm xóa dữ liệu đang chờ, bỏ kết quả API cũ và giữ lệnh đã gửi theo node ban đầu; không tạo số đo cho trạm chưa chạy.
- `npm test`: 34/34 đạt. Bổ sung trường hợp không có middleware, giữ nút qua polling, telemetry đến muộn, chuyển trạm trong lúc slider/mute đang chờ, chọn đủ bốn trạm ở demo/real.
- `tools/verify-browser.cjs`: 23 kiểm tra Chrome đạt, gồm dropdown N01–N04 ở ba chế độ, khi middleware lỗi, URL/thẻ active, nút không bị thay sau polling, viewport mobile 390/320px và các kiểm tra CSV/PDF trước đó. Trạng thái ACK online dùng fixture UI, không thay kết quả ESP32 thật.
- Trong quá trình chạy hồi quy, sửa thứ tự sự kiện `/real` khi nhiều sự kiện có cùng mili giây: đọc log ưu tiên dòng ghi sau, thống nhất với thứ tự mới trước lúc chạy.
- Bài MQTT chờ ACK và telemetry sau `set_noise` riêng biệt: ACK có thể tới trước gói số đo tiếp theo, nên không dùng ACK làm bằng chứng web đã nhận số đo mới.
- Chạy lại `npm run test:mqtt`: PASS với bốn thiết bị phần mềm qua broker thật. ZIP của bản bộ chọn trạm được thử cài sạch: `npm ci`, 34 test và HTTP asset/dropdown N04 đều đạt; kết quả ở `data/verification/release-smoke.json`.
- Minh chứng: `data/verification/browser-review.json`; ảnh mới ở `output/browser-review/`. Các số 30 test / 18 kiểm tra ở mục trước là kết quả của bản trước khi thêm bộ chọn trạm.

## Sửa khôi phục Telegram và lịch sử thiết bị thực tế — 27/11/2026

- `npm test`: 30/30 đạt (25 test cấp cao nhất và 5 trường hợp con). Bổ sung JSON Telegram bị cắt dở, null, object, phần tử null và phần tử thiếu trường; bản gốc được giữ nguyên trong `.corrupt-*`, tin mới gửi được qua transport giả lập, restart không gửi lại tin đã xác nhận.
- Kênh `/real` nạp lại 300 sự kiện mới nhất, sắp xếp mới trước, lọc theo trạm và bỏ dòng log sai. Đuôi file bị cắt dở được tách dòng trước khi ghi tiếp. Kiểm thử xác nhận restart giữ sự kiện mới, giữ trạng thái offline và không phát lại thông báo từ lịch sử.
- `npm run test:mqtt`: PASS với 4 thiết bị phần mềm và group/dữ liệu test riêng. Server khởi động với outbox hỏng, giữ bản sao; telemetry/lệnh/ACK/CSV và số đo/sự kiện kênh thực tế qua restart đều đạt. Telegram tắt trong bài tích hợp, không gửi tin thật.
- `node tools/verify-browser.cjs`: 18/18 kiểm tra đạt trên Chrome headless. Ba chế độ không tràn ngang toàn trang ở desktop 1440px và viewport mobile 390/320px; đã xem ảnh bố cục. Demo mở/phục hồi sự cố và tải CSV đúng trạm. Trạng thái chờ ACK/đã thực thi/timeout và lệnh chọn N03 được thử bằng fixture UI, không phải ESP32 thật. Không có lỗi JavaScript trang.
- Phiếu N03 mở từ link trên dashboard, nút gọi `window.print`, CSS in ẩn nút, xuất PDF qua Chrome thành công; sai trạm trả 404. PDF một trang được render lại và xem trực quan, chữ tiếng Việt rõ. Đây là PDF từ dữ liệu fixture, chưa xác nhận hộp thoại Save as PDF hoặc máy in Windows.
- Minh chứng: `data/verification/browser-review.json`, ảnh/CSV/PDF ở `output/browser-review/` (trong ZIP: `verification/browser-review/`). Module `playwright-core` được cài tạm ngoài project, không đổi dependency ứng dụng. Bổ sung yêu cầu Node >=22.11; môi trường kiểm tra là 24.11.0.
- Script đóng gói có bước `--candidate` để tạo ZIP thử riêng; kiểm tra cài sạch đọc số test thực tế. ZIP cuối phải khớp toàn bộ danh sách/hash runtime đã thử.
- ZIP ứng viên của bản sửa đã được giải nén vào thư mục tạm mới: `npm ci` đạt, 30/30 test đạt, server chạy không có cấu hình riêng, ba chế độ/assets trả HTTP 200 và lệnh sai trả 400. Kết quả hiện tại: `data/verification/release-smoke.json`; kết quả cũ được giữ ở `release-smoke-before-recovery-fixes.json`. ZIP cuối được kiểm tra CRC/hash và loại cấu hình bí mật khi đóng gói.
- Còn chờ: cảm biến vật lý và hiệu chuẩn, thao tác biến trở trực tiếp nhiều vị trí, nghe còi/đối chiếu đầy đủ OLED/LED, điện thoại thật, CSV trong Excel, hộp thoại in hệ thống và cắt Internet thật. Không dùng kết quả headless/fixture để đánh dấu các mục này là đạt.

## Cách ly trạm và kiểm tra gói sạch — 27/11/2026

- `tools/verify-station-outage.cjs`: cả bốn Wokwi online; dừng riêng N04 thì N01/N02/N03 vẫn online, nhận hai lượt mẫu mới; chạy lại N04 thì cả bốn online. Minh chứng: `data/verification/four-station-outage.json`.
- `tools/verify-release.cjs`: giải nén ZIP vào thư mục tạm mới, không có `.env`/`node_modules`; `npm ci` thành công, 23/23 test unit/DOM đạt; server cổng 18085 chạy với group và thư mục dữ liệu riêng, Telegram tắt, không có số đo tự tạo.
- `/`, `/demo`, `/real` và assets trả 200, CSV có metadata nguồn, lệnh sai bị từ chối 400. Bằng chứng: `data/verification/release-smoke.json`.
- ZIP cuối chứa checklist, hồ sơ và bằng chứng; kiểm tra CRC/SHA256, loại `.env`, quét không chứa token bot đang dùng. Runtime cuối được đối chiếu từng SHA256 với runtime trong bản đã cài/chạy thử; cập nhật tài liệu không làm thay đổi kết quả chạy.
- Bổ sung lưu đồ firmware/middleware và bảng kết quả T01–T37 trong `ho-so/`. Các mục UI, nghe còi, điện thoại và thử cắt Internet thật vẫn ghi rõ chưa hoàn tất.

## Telegram thật với Wokwi N01 — 27/11/2026

- Đã đọc cấu hình bot và chat cá nhân từ `.env`, khởi động lại middleware.
- `node tools/verify-telegram-n01.cjs`: đạt 5 bước. Wokwi N01 nhận mức xanh có ACK, chuyển đỏ kéo dài mở sự cố, Telegram Bot API xác nhận gửi tin cảnh báo, về xanh kéo dài ghi phục hồi và API xác nhận gửi tin phục hồi.
- Đúng hai thông báo cho sự cố được thử, cả hai trạng thái `sent`. Kết thúc N01 ở 40 dB*, mức xanh.
- Minh chứng: `data/verification/telegram-n01-1795778042033.json`. Không chứa token.
- Người dùng đã cung cấp ảnh cuộc trò chuyện Telegram có tin đỏ lúc 18:14:19 và phục hồi lúc 18:14:46 ngày 27/11/2026, cùng mã `45379590-a115-4026-9e5e-cb67dc735277`. Đã xác nhận nhận tin thật trên Telegram; ảnh là giao diện máy tính, chưa xác nhận riêng trên điện thoại. Cần lưu ảnh vào bộ minh chứng nộp.

## Web demo và kênh thiết bị thực tế — 25/11/2026

- `npm test`: 22/22 đạt. Demo mở/phục hồi sự cố sau 15 giây, dữ liệu bốn trạm độc lập và không gọi API gửi dữ liệu. Trang thực tế chờ khi chưa có thiết bị, không tự tạo số đo.
- Kênh thực tế từ chối dữ liệu mô phỏng và lệnh sửa số đo, giữ ACK mute theo trạm và khôi phục số đo sau restart ở trạng thái offline.
- `npm run test:mqtt` đạt: probe phần mềm qua topic airnoise-real nhận riêng số 72, không đổi số 41 của Wokwi cùng mã N01; từ chối bản tin simulated:true, cấm chỉnh số đo, khôi phục riêng sau restart. Đây là kiểm tra giao thức bằng phần mềm, không phải đo với cảm biến vật lý.
- HTTP `/demo`, `/real`, JS/CSS trả 200; API thực tế chưa có thiết bị trả latest:null và lệnh set_noise bị từ chối 400.
- Chưa kiểm tra với cảm biến vật lý; chưa có firmware đo cho phần cứng. Trình điều khiển browser không khả dụng, nên giao diện được kiểm tra bằng DOM giả lập và HTTP; chưa kiểm tra trực quan bằng trình duyệt.

## Telegram cá nhân và phiếu sự cố — 25/11/2026

- `npm test`: 19/19 đạt, gồm gửi giả lập HTTP, không gửi khi chưa cấu hình, khử trùng sự kiện qua restart, thử lại khi lỗi mạng/429, dừng khi sai token và báo phục hồi.
- Dashboard kiểm tra hiển thị trạng thái Telegram và liên kết phiếu đúng sự cố/trạm. Phiếu HTML escape dữ liệu và ghi rõ khi gián đoạn; dùng hộp thoại in của trình duyệt để lưu PDF.
- Chưa gửi Telegram thật: chưa có token bot và Chat ID cá nhân. Kiểm thử dùng transport giả lập, không gửi ra tài khoản bên ngoài. Firmware không đổi.
- `npm run test:mqtt`: đạt với bốn thiết bị Node.js giả lập qua broker MQTT thật; lệnh/ACK theo trạm, CSV, sự cố và khôi phục trạng thái vẫn hoạt động.
- Kiểm tra HTTP server cổng 8000: dashboard có bảng Telegram, API báo chưa cấu hình đúng thực tế; phiếu sự cố trả 200 và truy cập sự cố bằng sai trạm trả 404.

## Hoàn thiện lịch sử và khôi phục dữ liệu

- `npm test`: 14/14 đạt. Bổ sung kiểm tra gián đoạn dữ liệu, khôi phục sự cố ở trạng thái offline, lỗi downlink không làm bỏ mẫu hợp lệ và không chặn phát hiện sự cố.
- Journal sự cố riêng giữ được lịch sử dù có hơn 300 lệnh trong log; phục hồi từ journal sau restart, đọc bỏ dòng hỏng và vẫn ghi/đọc được sự cố tiếp theo.
- Có bảng sự cố trên dashboard và CSV riêng theo trạm. Thời gian sự kiện không được trình bày như số đo liên tục khi đã có khoảng gián đoạn.
- Firmware không thay đổi trong đợt này; các kết quả build và kiểm thử Wokwi ở dưới thuộc đợt firmware đã ghi nhận trước đó.

## Bản bốn trạm ngày 25 tháng 11 năm 2026

- Build n01/n02/n03/n04: cả 4 SUCCESS. Nguồn chính đã đồng bộ sang từng project; BIN và ELF chép sang `firmware/` được đối chiếu nguyên byte với build root, kiểm tra đúng chuỗi ID trong binary.
- `npm test`: 10/10 đạt, gồm chọn trạm trên dashboard, hủy giá trị thanh kéo đang chờ khi chuyển trạm, lệnh/ACK không lẫn trạm, timeout, peak và phục hồi.
- `node tests/fleet-integration.cjs`: đạt với 4 thiết bị giả qua MQTT thật; kiểm tra dữ liệu/lệnh/ACK/lịch sử riêng, sai ID/topic, CSV theo trạm, khôi phục biểu đồ/sự kiện sau restart. Đây là kiểm tra phần mềm, không thay thế Wokwi.
- `node tools/verify-fleet-wokwi.cjs`: 9/9 bước đạt với 4 phiên Wokwi ESP32 thật. Đã nhận bốn ID online; đặt N01=40, N02=65, N03=75, N04=50 dB*; kiểm tra không đổi nhầm trạm; tắt/cho phép còi riêng N03 có ACK; đưa cả bốn về 40 dB*.
- Minh chứng máy đọc được: `data/fleet-wokwi-verification.json`. Gói code sạch chép minh chứng vào `verification/`.
- Đã sửa peak bị bỏ sót trong 15 giây đầu, chặn lệnh khi mẫu đã cũ, khôi phục trạng thái sau restart với trạng thái offline đến khi có mẫu mới.
- Firmware cuối gửi số đo mỗi 2 giây mô phỏng, CPU 80 MHz, MQTT keepalive 120 giây để giảm tải và hạn chế rớt mạng khi mô phỏng chậm. Các thời gian thực tế vẫn phụ thuộc tốc độ Wokwi/máy chạy.
- Chưa khẳng định đã chạy timer mute 60 giây cho cả bốn cùng lúc. Quy trình timer đầy đủ dưới đây đã kiểm tra trên N01 ở đợt trước; phần logic chung và tách trạm được kiểm tra lại ở đợt này.

## Bản N01 đã kiểm tra ở đợt trước

- PlatformIO `run -e n01`: SUCCESS, Flash 824801 bytes, RAM 46404 bytes (firmware có input web).
- `npm test`: 5/5 đạt. Kiểm tra giờ Việt Nam, ngưỡng xanh/vàng/đỏ, cảnh báo 15 giây/phục hồi, ACK đúng ID, timeout, offline/reconnect và chặn số đo không hợp lệ.
- `node tests/mqtt-integration.cjs`: đạt trên broker HiveMQ thật với nhóm test riêng và thiết bị giả bằng Node.js. Đã kiểm tra uplink, lệnh tự động, ACK, HTTP mute + ACK, sự kiện mở/phục hồi và log xuống đĩa. Đây không phải kết quả chạy firmware trên Wokwi.
- HTTP `/` trả 200; `/api/state` xác nhận middleware kết nối broker và đăng ký topic thành công.
- Đã chạy firmware ESP32 trên Wokwi, không dùng thiết bị giả trong bài `node tools/verify-wokwi.cjs`: web input 40 dB*/xanh, L−3/vàng, 75 dB*/đỏ; ACK đúng lệnh và telemetry đúng số đo/nguồn input.
- Vượt mốc kéo dài mở sự kiện; về xanh kéo dài ghi phục hồi: đạt trên Wokwi.
- Mute có ACK muted=true, mức cảnh báo vẫn đỏ; sau bộ đếm 60 giây của ESP32, telemetry tự trở lại muted=false và vẫn đỏ: đạt. Đã quan sát LED đỏ khi mute và LED xanh khi phục hồi. Kiểm tra trạng thái firmware, không đo âm lượng thực của loa.
- Quay lại biến trở, rồi đặt lại web 40 dB*: ACK và telemetry đúng. Xuất CSV trả 200, có mẫu đo lưu đĩa.
- Chi tiết chạy kiểm tra: `data/wokwi-verification.json`. Dữ liệu và sự kiện nằm trong `data/*.jsonl`.
- Đã dừng mô phỏng Wokwi thật: middleware ghi offline sau hơn 30 giây không nhận mẫu. Chạy lại Wokwi: có `device_reconnected`, MQTT online và trạm nhận lại lệnh web 40 dB*.
- License Wokwi trong VS Code đã báo được kích hoạt; không còn dùng kết luận license hết hạn của phiên trước.

Dashboard tách rõ trạng thái lệnh đã gửi và lệnh đã có ACK, không suy đoán đã thực thi. Video demo và phép đo âm thanh thật chưa nằm trong các kiểm tra trên.
# Sửa đăng ký MQTT sau reconnect và chạy lại server

Phát hiện server cũ vẫn giữ cổng 8000, chưa tải cấu hình mới. MQTT.js có thể trả grants rỗng khi topic đã nằm trong bộ nhớ resubscribe, khiến cờ subscribed bị gán false. Bản sửa quản lý đăng ký lại chủ động, buộc SUBSCRIBE có đủ topic sau mỗi connect, thử lại khi SUBACK bị từ chối/thiếu và bỏ qua callback cũ sau disconnect. Unit có 50 trường hợp đạt. `tools/verify-mqtt-reconnect.cjs` kiểm thử broker thật qua ba phiên kết nối, hai lần ngắt socket, cả ba đều nhận lại dữ liệu. Namespace thử riêng, không gửi lệnh tới thiết bị người dùng.

Sau khi khởi động server mới và Start mô phỏng N01 trong VS Code, API cổng 8000 xác nhận online, nhận mẫu Wokwi có uptime tăng và ACK, controlSource middleware. Telegram tắt trong phiên sửa lỗi; cấu hình .env được giữ nguyên. Báo cáo reconnect ở data/verification/mqtt-reconnect.json.

# Cập nhật mốc tham chiếu Việt Nam theo nguồn và trạm (đợt trước)

Theo kịch bản đã chọn: N01 dùng Bảng 5 QCVN 26:2025/BNNMT cho đường bộ tác động vùng A/B/C (68/68/58); N02 dùng mốc cơ sở Bảng 1 vùng B (55/50/45); N03/N04 dùng mốc cơ sở Bảng 1 vùng A (50/45/40). Ba cột tương ứng 06–18h, 18–22h, 22–06h giờ Việt Nam. N02–N04 giả định nguồn thuộc mục 1.3.3.1, chưa áp dụng hiệu chỉnh thời gian Bảng 2. Nguồn chính thức và giới hạn đo được ghi trong README và trên web.

Một cấu hình chung sinh lịch cho browser/server và firmware. Kiểm thử 48/48 unit/DOM, bao gồm ranh giới 06h/18h/22h, cùng một mức đo phân loại khác nhau theo trạm, ngưỡng lệnh đúng và nút Xanh thực sự về xanh ban đêm. Chrome 21/21 và mic 15/15 đạt; bài MQTT nhóm riêng 7/7 đạt. Bốn firmware N01–N04 build thành công. Mic tiếp tục dBFS riêng. Không thử loa/mic vật lý hoặc đánh giá tuân thủ âm học.

# Cập nhật hiển thị MQTT và nhật ký ESP32 (đợt trước)

Web có trạng thái broker/subscription, ba topic của trạm, bộ đếm data/ACK theo phiên server, bảng 20 mẫu gần nhất và nhãn dữ liệu cũ khi offline. Tên trạm lấy thống nhất từ bộ chọn. Engine lưu sự kiện đổi mức ngay cả khi đỏ ngắn dưới 15 giây, đổi đầu ra/mute/input, đặt lại uptime, cùng các sự kiện kết nối, lệnh/ACK và sự cố/phục hồi sẵn có. CSV sự kiện đọc toàn bộ file theo trạm, không giới hạn bởi 80 hàng đang hiển thị. CSV số đo bổ sung LED, mốc thiết bị, uptime và đồng bộ giờ. Firmware gửi thêm khi đổi mức LED hoặc trạng thái mute trong lúc MQTT còn kết nối.

45/45 unit/DOM đạt; 21/21 kiểm tra Chrome đạt, có bảng telemetry, topic, nhãn offline và CSV sự kiện. `tests/mqtt-observability.cjs` đạt 7 kiểm tra qua broker công cộng với thiết bị phần mềm N03 trong nhóm riêng: data/command/ACK, đổi mức tức thời, đỏ kéo dài, mute, phục hồi, ghi file/CSV theo trạm và khôi phục sau restart. Telegram tắt trong bài thử. Công cụ start/restart thử trên cổng riêng 18090, không dừng server đang dùng cổng 8000. Dữ liệu chưa truyền được trong lúc mất mạng/server tắt không có cơ chế gửi bù ở firmware hiện tại. Bài thử phần mềm không thay thế quan sát Wokwi hoặc phần cứng vật lý.

# Cập nhật âm báo 5 giây và tên trạm (đợt trước)

Mỗi lượt âm báo mic và nút Thử loa phát một tiếng bíp dài 5 giây, nghỉ 1 giây rồi nhắc lại nếu cảnh báo còn hoạt động. Dừng mic, đổi trạm, thay ngưỡng, xuống dưới ngưỡng hoặc bỏ chọn âm báo sẽ ngắt tiếng đang phát. Điều kiện kích hoạt vẫn là đạt/vượt ngưỡng liên tục 5 giây.

Tên và thứ tự: N01 — Khu vực tuyến đường; N02 — Khu vực dân cư; N03 — Khu vực trường học; N04 — Khu vực bệnh viện. Giao diện, dropdown và server dùng cùng cách gọi. Unit kiểm tra lịch phát dài 5 giây và hủy âm; Chrome kiểm tra âm đầu ra, chu kỳ nhắc lại và tên trạm. Kết quả: 43 unit/DOM, 19 kiểm tra giao diện, 15 kiểm tra mic đạt. Loa vật lý vẫn cần xác nhận bằng Thử loa trên máy người dùng.

# Cập nhật demo và âm báo mic (đợt trước)

Mục Thiết bị thực tế đã bỏ khỏi menu của ba chế độ demo; `/real` chuyển tới `/demo` và giữ trạm đang chọn. Giao diện demo trình duyệt không còn nhánh hiển thị cảm biến vật lý.

Âm báo mic trước đây chỉ phát hai bíp ngắn, gain 0,035, một lần mỗi đợt nên có thể khó nghe hoặc bỏ lỡ. Bản mới dùng gain 0,18 với hai nhịp dài hơn, nhắc lại mỗi 2 giây khi còn cảnh báo. Có nút Thử loa và trạng thái phát âm. Lỗi tạo âm báo không làm dừng thu PCM. Cảnh báo vẫn yêu cầu đạt/vượt ngưỡng liên tục 5 giây.

Đợt kiểm thử cập nhật: 43/43 unit/DOM, 19/19 kiểm tra giao diện Chrome, 15/15 kiểm tra mic. Kiểm tra mic xác nhận PCM đầu ra âm báo khác 0, đúng thời gian phát nhắc lại và ngừng nhắc khi tắt âm. Chrome dùng mic giả với WAV tổng hợp và tắt đầu ra loa vật lý; chưa xác nhận khả năng nghe loa, âm lượng Windows hoặc đầu ra tai nghe của máy người dùng. Bấm Thử loa trên máy để xác nhận phần này.

Chi tiết trong `data/verification/browser-review.json` và `data/verification/mic-review.json`. Các kết quả phía dưới thuộc những đợt trước, có thể mô tả giao diện cũ.

