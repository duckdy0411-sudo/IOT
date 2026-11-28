# AIRWATCH - CHAY DONG THOI 4 TRAM WOKWI

## Cach de nhat: 4 cua so VS Code

1. Giai nen file ZIP, mo thu muc `air-noise-demo-fixed`.
2. Mo VS Code -> File -> Open Folder -> `4-tram-wokwi/N01`.
3. PlatformIO: Build (env:esp32dev), cho SUCCESS. Mo `diagram.json`, F1 -> Wokwi: Start Simulator. De cua so mo va simulator tiep tuc chay.
4. Lap lai trong **cua so VS Code rieng** voi `4-tram-wokwi/N02`, `N03`, `N04`. Khong dong simulator da chay.
5. Mo `Mo-Airwatch.vbs` de mo Dashboard (can Python), hoac mo `website/index.html` trong trinh duyet.
6. Bam `Ket noi ESP32 / MQTT` -> `Ket noi ca 4 tram`. Ma nhom phai la `nhom-iot-demo-7381`.
7. Doi 15-20 giay de nhan ban tin. Ca 4 tram se hien `Dang hoat dong` neu ca 4 simulator va MQTT broker dang chay.
8. Click N01/N02/N03/N04 chi de doi giao dien xem, KHONG dung cac simulator.

## Quan trong

- Moi thu muc N01-N04 co firmware duoc build voi ID va ten tram rieng. Ca 4 dung chung broker `broker.hivemq.com` va GROUP_ID `nhom-iot-demo-7381`.
- Moi tram gui 1 ban tin/5 giay. Neu khong nhan du lieu qua 15 giay, Dashboard hien `Mat tin hieu`. Neu chua nhan ban tin, hien `Cho du lieu`.
- 4 simulator dong thoi co the ton RAM/CPU. Kiem tra gioi han tai khoan Wokwi / VS Code license.
- Website o che do `Mo phong 4 tram` tu tao du lieu, khong phai du lieu tu ESP32. Can bam `Ket noi ESP32 / MQTT` de chuyen sang MQTT.
- Ban nay CHUA them database; lich su du lieu trong website chi la phien trinh duyet.

## Thu muc

- `4-tram-wokwi/N01` -> Tuyen duong
- `4-tram-wokwi/N02` -> Khu dan cu
- `4-tram-wokwi/N03` -> Truong hoc
- `4-tram-wokwi/N04` -> Benh vien
- `website` -> Dashboard chung

## Phuong an thay the

`platformio.ini` tai thu muc goc co 4 environment `n01`, `n02`, `n03`, `n04`. Co the build tung environment; tuy nhien de chay 4 simulator dong thoi, nen dung 4 thu muc con o tren de moi simulator co duong dan firmware rieng.
