(() => {
  const $ = (id) => document.getElementById(id);
  const stations = [
    { id: 'N01', name: 'Khu vực tuyến đường', detail: 'Điểm giám sát giao thông', base: { pm25: 22, co2: 650, noise: 61, temp: 30.2, humidity: 62 } },
    { id: 'N02', name: 'Khu vực dân cư', detail: 'Điểm giám sát khu dân cư', base: { pm25: 18, co2: 610, noise: 48, temp: 29.1, humidity: 67 } },
    { id: 'N03', name: 'Khu vực trường học', detail: 'Điểm giám sát khuôn viên trường', base: { pm25: 16, co2: 590, noise: 45, temp: 28.5, humidity: 65 } },
    { id: 'N04', name: 'Khu vực bệnh viện', detail: 'Điểm giám sát khuôn viên bệnh viện', base: { pm25: 14, co2: 560, noise: 42, temp: 28.0, humidity: 64 } },
  ].map((s) => ({ ...s, latest: null, series: [], lastSeen: null, count: 0, openIncident: null, alertCount: 0, clearCount: 0 }));
  const presets = {
    clean: { pm25: 18, co2: 620, noise: 45 },
    dust: { pm25: 18, co2: 620, noise: 68 },
    noise: { pm25: 18, co2: 620, noise: 78 },
    mixed: { pm25: 18, co2: 620, noise: 92 },
  };
  function loadSavedIncidents() {
    try { return JSON.parse(localStorage.getItem('airwatch-incidents') || '[]').map((item) => ({ ...item, when: new Date(item.when) })); }
    catch { return []; }
  }
  const state = { mode: 'demo', selected: 'N01', paused: false, client: null, timer: null, count: 0, incidents: loadSavedIncidents(), allSamples: [] };
  for (const site of stations) {
    const pending = state.incidents.find((item) => item.stationId === site.id && item.status.startsWith('Phiếu tự tạo'));
    if (pending) site.openIncident = pending.id;
  }
  // Wokwi simulation time may advance slower than wall-clock time.
  const STATION_TIMEOUT_MS = 60000; // 60 seconds; configurable for slower machines
  const MQTT_DIAGNOSTICS = true;
  const colors = { pm25: '#31a38e', noise: '#e5a545', aqi: '#5a82dc' };

  function calcAqi(pm) {
    const bps = [[0,12,0,50],[12.1,35.4,51,100],[35.5,55.4,101,150],[55.5,150.4,151,200],[150.5,250.4,201,300],[250.5,350.4,301,400],[350.5,500.4,401,500]];
    const c = Math.round(Number(pm || 0) * 10) / 10;
    for (const [lo, hi, ilo, ihi] of bps) if (c <= hi) return Math.round((ihi - ilo) * (c - lo) / (hi - lo) + ilo);
    return 500;
  }
  function aqiLevel(aqi) {
    if (aqi <= 50) return ['Tốt', 'good'];
    if (aqi <= 100) return ['Trung bình', 'medium'];
    if (aqi <= 150) return ['Kém', 'medium'];
    if (aqi <= 200) return ['Xấu', 'bad'];
    if (aqi <= 300) return ['Rất xấu', 'bad'];
    return ['Nguy hại', 'bad'];
  }
  function timeText(date = new Date()) { return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }
  function toast(message) { $('toast').textContent = message; $('toast').classList.add('show'); setTimeout(() => $('toast').classList.remove('show'), 2600); }
  function selectedStation() { return stations.find((s) => s.id === state.selected) || stations[0]; }
  function referenceLimit(site, when = new Date()) {
    const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', hourCycle: 'h23' }).format(when));
    const night = hour < 6 || hour >= 22;
    if (site.id === 'N01') return night ? 58 : 68;
    const day = site.id === 'N02' ? 55 : 50;
    return day - (night ? 10 : hour >= 18 ? 5 : 0);
  }
  function severity(data) { return data.noise > data.limit ? 'bad' : data.noise >= data.limit - 5 ? 'medium' : 'good'; }
  function alertsFor(data) {
    const aqi = data.aqi ?? calcAqi(data.pm25);
    const alerts = [];
    if (severity(data) !== 'good') alerts.push(`${severity(data) === 'bad' ? 'Vượt' : 'Gần'} mốc tham chiếu ${data.limit} dB; số đo mô phỏng ${data.noise.toFixed(1)} dB*`);
    return alerts;
  }
  function recordIncident(site, data, alerts, when) {
    const type = 'Tiếng ồn';
    const severe = severity(data) === 'bad';
    const id = `MT-${when.toISOString().replace(/[-:TZ.]/g, '').slice(0, 14)}-${site.id}`;
    const incident = { id, stationId: site.id, stationName: site.name, when, type, severity: severe ? 'Cao' : 'Cần kiểm tra', status: 'Phiếu tự tạo · chưa gửi', alerts, data: { ...data } };
    state.incidents.unshift(incident);
    state.incidents = state.incidents.slice(0, 100);
    site.openIncident = id;
    site.clearCount = 0;
    renderIncidents();
    toast(`Đã tự lập phiếu ${id} tại ${site.name}.`);
  }
  function handleSample(site, raw, when = new Date()) {
    const pm25 = Number(raw.pm25) || 0;
    const data = {
      pm25,
      limit: state.mode === 'mqtt' && raw.simulated === true && Number.isFinite(raw.noiseLimit) ? raw.noiseLimit : referenceLimit(site, when),
      aqi: Number.isFinite(Number(raw.aqi)) && raw.aqi !== '' ? Number(raw.aqi) : calcAqi(pm25),
      co2: Number(raw.co2) || 400,
      noise: Number(raw.noise) || 30,
      temp: Number(raw.temp) || 0,
      humidity: Number(raw.humidity ?? raw.hum) || 0,
    };
    const alerts = alertsFor(data);
    site.latest = { ...data, alerts, time: when };
    site.lastSeen = when;
    if (MQTT_DIAGNOSTICS && state.mode === 'mqtt') console.info(`[AIRWATCH] ${site.id}: nhận bản tin #${site.count + 1} lúc ${timeText(when)}`);
    site.count++;
    site.series.push(site.latest);
    if (site.series.length > 24) site.series.shift();
    state.allSamples.push({ ...site.latest, stationId: site.id, stationName: site.name });
    if (state.allSamples.length > 2000) state.allSamples.shift();
    if (alerts.length) {
      site.alertCount++;
      site.clearCount = 0;
      if (site.alertCount >= 3 && !site.openIncident) recordIncident(site, data, alerts, when);
    } else {
      site.alertCount = 0;
      if (site.openIncident) site.clearCount++;
      if (site.openIncident && site.clearCount >= 3) {
        const issue = state.incidents.find((x) => x.id === site.openIncident);
        if (issue) issue.status = 'Đã về ngưỡng · cần người phụ trách xác nhận';
        site.openIncident = null;
        site.clearCount = 0;
        renderIncidents();
      }
    }
    state.count++;
    renderFleet();
    if (site.id === state.selected) renderStation(site);
  }
  function renderFleet() {
    $('fleet').innerHTML = stations.map((site) => {
      const offline = state.mode === 'mqtt' && (!site.lastSeen || Date.now() - site.lastSeen.getTime() > STATION_TIMEOUT_MS);
      const bad = !!site.latest?.alerts.length;
      const status = offline ? (site.lastSeen ? 'Mất tín hiệu' : 'Chờ dữ liệu') : bad ? 'Cảnh báo' : 'Đang hoạt động';
      return `<button class="site-card ${site.id === state.selected ? 'selected' : ''}" data-site="${site.id}" type="button"><div class="site-top"><span class="site-id">TRẠM ${site.id}</span><span class="site-state ${offline ? 'offline' : bad ? (severity(site.latest) === 'bad' ? 'bad' : 'medium') : ''}">${status}</span></div><div class="site-name">${site.name}</div><div class="site-sub">${site.detail}</div></button>`;
    }).join('');
    document.querySelectorAll('[data-site]').forEach((button) => button.addEventListener('click', () => selectStation(button.dataset.site)));
  }
  function renderStation(site) {
    const data = site.latest;
    $('stationTitle').textContent = `Trạm ${site.id} · ${site.name}`;
    $('aqi').textContent = data ? data.noise.toFixed(1) : '--';
    $('pm25').textContent = data ? data.pm25.toFixed(1) : '--';
    $('co2').textContent = data ? Math.round(data.co2) : '--';
    $('noise').textContent = data ? data.noise.toFixed(1) : '--';
    $('temp').textContent = data ? data.temp.toFixed(1) : '--';
    $('humidity').textContent = data ? Math.round(data.humidity) : '--';
    $('samples').textContent = site.count;
    $('thresholdInfo').textContent = `Mốc L = ${data ? data.limit : referenceLimit(site)} dB · Xanh < L−5; vàng L−5 đến L; đỏ > L. Mô phỏng, chưa đánh giá tuân thủ.`;
    const [label, klass] = !data ? ['Chờ dữ liệu', 'good'] : severity(data) === 'bad' ? ['Đỏ · Vượt mốc', 'bad'] : severity(data) === 'medium' ? ['Vàng · Gần mốc', 'medium'] : ['Xanh · Bình thường', 'good'];
    $('aqiLevel').textContent = data ? `${label} · mốc ${data.limit} dB · giờ Việt Nam` : 'Đang chờ bản tin của trạm';
    $('aqiCard').className = `card metric aqi ${data ? klass : 'good'}`;
    const alerts = data?.alerts || [];
    const bad = alerts.length > 0;
    $('alertBox').className = `alert-box ${bad ? klass : ''}`;
    $('alertDot').className = `dot ${bad ? (klass === 'medium' ? 'amber' : 'red') : 'green'}`;
    $('alertTitle').textContent = !data ? 'Chưa có dữ liệu' : bad ? label : 'Xanh · Tiếng ồn trong ngưỡng';
    $('alertMessage').textContent = bad ? alerts.join(' · ') : !data ? 'Chưa nhận được dữ liệu từ trạm này.' : 'Chưa phát hiện tiếng ồn vượt ngưỡng demo.';
    $('stationState').textContent = !data ? 'Chờ dữ liệu' : bad ? label : 'Xanh · Ổn định';
    $('stationState').style.color = bad ? (klass === 'medium' ? 'var(--amber)' : 'var(--red)') : 'var(--teal)';
    $('lastUpdated').textContent = data ? `Cập nhật lúc ${timeText(data.time)}` : 'Chưa có bản tin';
    $('history').innerHTML = site.series.slice().reverse().slice(0, 6).map((r) => `<tr><td>${timeText(r.time)}</td><td>${site.id}</td><td>${r.pm25.toFixed(1)}</td><td>${r.aqi}</td><td>${Math.round(r.co2)}</td><td>${r.noise.toFixed(1)}</td><td><span class="badge ${r.alerts.length ? 'bad' : ''}">${r.alerts.length ? 'Cảnh báo' : 'Ổn định'}</span></td></tr>`).join('') || '<tr><td colspan="7" class="empty-row">Chưa nhận dữ liệu.</td></tr>';
    if (state.mode === 'demo') {
      $('pmSlider').value = site.base.pm25; $('coSlider').value = site.base.co2; $('noiseSlider').value = site.base.noise;
      $('pmOut').textContent = `${site.base.pm25} µg/m³`; $('coOut').textContent = `${site.base.co2} ppm`; $('noiseOut').textContent = `${site.base.noise} dB`;
    }
    $('pauseBtn').textContent = state.paused ? 'Tiếp tục' : 'Tạm dừng';
    drawChart(site);
  }
  function selectStation(id) { if (!stations.some((s) => s.id === id)) return; state.selected = id; renderFleet(); renderStation(selectedStation()); }
  function renderIncidents() {
    localStorage.setItem('airwatch-incidents', JSON.stringify(state.incidents));
    $('incidentCount').textContent = `${state.incidents.length} phiếu`;
    $('incidentHistory').innerHTML = state.incidents.map((issue) => `<tr><td><strong>${issue.id}</strong><br><span style="color:#8995a6">${timeText(issue.when)}</span></td><td>${issue.stationId} · ${issue.stationName}</td><td>${issue.type}</td><td><span class="badge bad">${issue.severity}</span></td><td>${issue.status}</td><td><button class="preset" data-print="${issue.id}">In / lưu PDF</button></td></tr>`).join('') || '<tr><td colspan="6" class="empty-row">Chưa phát hiện sự cố. Khi một trạm vượt ngưỡng liên tiếp, phiếu sẽ tự tạo tại đây.</td></tr>';
    document.querySelectorAll('[data-print]').forEach((button) => button.addEventListener('click', () => printIncident(button.dataset.print)));
  }
  function escapeHtml(value) { return String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }
  function printIncident(id) {
    const issue = state.incidents.find((x) => x.id === id);
    if (!issue) return;
    const d = issue.data;
    $('reportDoc').innerHTML = `<div style="text-align:center"><strong>HỒ SƠ THEO DÕI TIẾNG ỒN</strong><h1>PHIẾU GHI NHẬN TIẾNG ỒN VƯỢT NGƯỠNG</h1><div class="report-meta">Mã phiếu: ${escapeHtml(issue.id)} · Lập lúc: ${escapeHtml(issue.when.toLocaleString('vi-VN'))}</div></div><h2>1. Vị trí và loại sự cố</h2><p><strong>Điểm giám sát:</strong> ${escapeHtml(issue.stationId)} — ${escapeHtml(issue.stationName)} (vị trí mô phỏng, cần bổ sung địa chỉ tọa độ thực tế).</p><p><strong>Nhóm sự cố:</strong> ${escapeHtml(issue.type)} · <strong>Mức độ:</strong> ${escapeHtml(issue.severity)}</p><h2>2. Số liệu tại thời điểm ghi nhận</h2><table><thead><tr><th>PM2.5</th><th>AQI mô phỏng</th><th>CO₂</th><th>Tiếng ồn tương đối</th><th>Nhiệt độ</th><th>Độ ẩm</th></tr></thead><tbody><tr><td>${d.pm25.toFixed(1)} µg/m³</td><td>${d.aqi}</td><td>${Math.round(d.co2)} ppm</td><td>${d.noise.toFixed(1)} dB*</td><td>${d.temp.toFixed(1)} °C</td><td>${Math.round(d.humidity)}%</td></tr></tbody></table><h2>3. Điều kiện kích hoạt</h2><p>${issue.alerts.map(escapeHtml).join('<br>')}</p><h2>4. Ghi chú và đề nghị xác minh</h2><p>Đây là phiếu tự động do hệ thống demo ghi nhận khi số liệu vượt ngưỡng cấu hình. Cần cơ quan/đơn vị phụ trách kiểm tra, đối chiếu với thiết bị quan trắc đạt chuẩn và xác nhận trước khi kết luận hoặc xử lý.</p><p><strong>Giới hạn dữ liệu:</strong> PM2.5, CO₂ và tiếng ồn hiện được mô phỏng bằng biến trở; đây chưa phải báo cáo quan trắc chính thức và phiếu này chưa được gửi tới cơ quan.</p><div class="signature"><div>Người lập phiếu<br><br><br>__________________</div><div>Đơn vị tiếp nhận<br><br><br>__________________</div></div>`;
    window.print();
  }
  function drawChart(site) {
    const canvas = $('trend'), box = canvas.getBoundingClientRect(), ratio = window.devicePixelRatio || 1;
    if (!box.width || !box.height) return;
    canvas.width = box.width * ratio; canvas.height = box.height * ratio;
    const c = canvas.getContext('2d'); c.scale(ratio, ratio);
    const w = box.width, h = box.height, p = { l: 34, r: 32, t: 10, b: 25 }, iw = w - p.l - p.r, ih = h - p.t - p.b;
    c.clearRect(0, 0, w, h); c.font = '10px Segoe UI,Arial'; c.fillStyle = '#91a0b3'; c.strokeStyle = '#edf1f5'; c.lineWidth = 1;
    for (let i = 0; i < 5; i++) { const y = p.t + ih * i / 4; c.beginPath(); c.moveTo(p.l, y); c.lineTo(w - p.r, y); c.stroke(); c.fillText(String(110 - i * 20), 2, y + 3); }
    const rows = site.series;
    if (rows.length < 2) { c.fillStyle = '#9ba8b8'; c.textAlign = 'center'; c.fillText('Đang thu thập dữ liệu trạm này…', w / 2, h / 2); return; }
    for (const [key, max, color] of [['noise', 110, colors.noise]]) {
      c.strokeStyle = color; c.lineWidth = 2; c.beginPath();
      rows.forEach((r, i) => { const x = p.l + i * iw / (rows.length - 1), y = p.t + ih * (1 - (Math.min(110, Math.max(30, r[key])) - 30) / 80); if (!i) c.moveTo(x, y); else c.lineTo(x, y); }); c.stroke();
    }
  }
  function sampleSite(site) {
    const b = site.base, jitter = (n) => (Math.random() - .5) * n;
    return { pm25: Math.max(0, b.pm25 + jitter(Math.max(2, b.pm25 * .06))), co2: Math.max(400, b.co2 + jitter(30)), noise: Math.max(30, b.noise + jitter(2)), temp: b.temp + jitter(.5), humidity: Math.min(100, Math.max(0, b.humidity + jitter(3))) };
  }
  function simulateAll() { if (state.mode !== 'demo' || state.paused) return; const now = new Date(); stations.forEach((site) => handleSample(site, sampleSite(site), now)); }
  function setPreset(name) {
    const preset = presets[name]; if (!preset) return;
    const site = selectedStation(); Object.assign(site.base, preset); const limit = referenceLimit(site); site.base.noise = limit + ({ clean: -10, dust: -3, noise: 3, mixed: 10 }[name] ?? 0);
    document.querySelectorAll('.preset[data-preset]').forEach((button) => button.classList.toggle('active', button.dataset.preset === name));
    simulateAll(); renderStation(site);
  }
  function setMode(mode) {
    const live = mode === 'mqtt'; state.mode = mode;
    $('modeText').textContent = live ? 'Dữ liệu MQTT trực tiếp' : 'Chế độ mô phỏng 4 trạm';
    $('modeBanner').className = `banner${live ? ' warn' : ''}`;
    $('modeBanner').innerHTML = live ? '<strong>Đang nghe dữ liệu ESP32 qua MQTT.</strong> Giao diện nhận các trạm N01–N04. Cần có node gửi dữ liệu cho từng mã trạm.' : '<strong>Đang mô phỏng bốn điểm giám sát.</strong> Mỗi trạm có dữ liệu riêng. Chọn thẻ trạm để xem chi tiết; các phiếu sự cố được tạo tự động từ ngưỡng demo.';
    $('controls').style.display = live ? 'none' : '';
    $('statusText').textContent = live ? 'Đang kết nối…' : 'Đang hoạt động';
    $('statusDot').className = `dot ${live ? 'amber' : 'green'}`;
    $('pauseBtn').disabled = live;
    renderFleet();
  }
  function stopMqtt() { if (state.client) { state.client.end(true); state.client = null; } }
  function connectMqtt() {
    const group = $('groupId').value.trim();
    if (!group) { toast('Hãy nhập mã nhóm MQTT.'); return; }
    if (typeof mqtt === 'undefined') { toast('Không tải được MQTT.js. Cần Internet để kết nối MQTT.'); return; }
    stopMqtt(); clearInterval(state.timer);
    stations.forEach((site) => { site.latest = null; site.series = []; site.lastSeen = null; site.count = 0; site.openIncident = null; site.alertCount = 0; site.clearCount = 0; });
    state.count = 0;
    setMode('mqtt'); renderStation(selectedStation());
    $('statusText').textContent = 'Đang nối broker…';
    const topic = `iot/${group}/airnoise/+/data`;
    state.client = mqtt.connect('wss://broker.hivemq.com:8884/mqtt', { clientId: 'airwatch-' + Math.random().toString(16).slice(2), clean: true, connectTimeout: 10000, reconnectPeriod: 3000 });
    state.client.on('connect', () => { state.client.subscribe(topic, (err) => { if (err) { console.error('[AIRWATCH] MQTT subscribe lỗi:', err); $('statusText').textContent = 'Lỗi đăng ký topic'; $('statusDot').className = 'dot amber'; return; } console.info('[AIRWATCH] Đã đăng ký:', topic); }); $('statusText').textContent = 'Đang nghe 4 trạm'; $('statusDot').className = 'dot green'; toast('Đã kết nối. Đang nghe N01–N04.'); });
    state.client.on('reconnect', () => { console.warn('[AIRWATCH] MQTT đang kết nối lại'); $('statusText').textContent = 'Đang kết nối lại…'; $('statusDot').className = 'dot amber'; });
    state.client.on('offline', () => { console.warn('[AIRWATCH] MQTT broker offline'); $('statusText').textContent = 'Mất kết nối broker'; $('statusDot').className = 'dot amber'; });
    state.client.on('error', (err) => { console.error('[AIRWATCH] MQTT lỗi:', err); $('statusText').textContent = 'Lỗi MQTT'; $('statusDot').className = 'dot amber'; });
    state.client.on('close', () => console.warn('[AIRWATCH] Kết nối MQTT đã đóng'));
    state.client.on('message', (topicName, payload) => {
      try {
        const d = JSON.parse(payload.toString());
        const id = d.node || topicName.split('/')[3];
        const site = stations.find((s) => s.id === id);
        if (site) handleSample(site, d);
      } catch { toast('Bản tin MQTT không đúng định dạng JSON.'); }
    });
  }
  function exportCsv() {
    if (!state.allSamples.length) { toast('Chưa có dữ liệu để xuất.'); return; }
    const rows = [['time','station_id','station_name','pm25_ug_m3','aqi_demo','co2_ppm','noise_relative_db','temperature_c','humidity_percent','alert'], ...state.allSamples.map((r) => [r.time.toISOString(),r.stationId,r.stationName,r.pm25,r.aqi,r.co2,r.noise,r.temp,r.humidity,r.alerts.length ? 'yes' : 'no'])];
    const csv = '\ufeff' + rows.map((row) => row.join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'noisewatch-4-stations.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast('Đã tải dữ liệu 4 trạm dạng CSV.');
  }
  function setSlidersToBase() {
    const s = selectedStation(); $('pmSlider').value = s.base.pm25; $('coSlider').value = s.base.co2; $('noiseSlider').value = s.base.noise;
    $('pmOut').textContent = `${s.base.pm25} µg/m³`; $('coOut').textContent = `${s.base.co2} ppm`; $('noiseOut').textContent = `${s.base.noise} dB`;
  }

  $('mqttToggle').addEventListener('click', () => { $('mqttPanel').classList.toggle('show'); if ($('mqttPanel').classList.contains('show')) $('mqttPanel').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  $('connectBtn').addEventListener('click', connectMqtt);
  $('demoBtn').addEventListener('click', () => { stopMqtt(); setMode('demo'); state.paused = false; $('pauseBtn').disabled = false; state.timer = setInterval(simulateAll, 3000); simulateAll(); toast('Đã quay lại mô phỏng bốn trạm.'); });
  $('pauseBtn').addEventListener('click', () => { state.paused = !state.paused; $('pauseBtn').textContent = state.paused ? 'Tiếp tục' : 'Tạm dừng'; if (!state.paused) simulateAll(); });
  $('exportBtn').addEventListener('click', exportCsv);
  document.querySelectorAll('.preset[data-preset]').forEach((button) => button.addEventListener('click', () => setPreset(button.dataset.preset)));
  for (const [id, key] of [['pmSlider','pm25'],['coSlider','co2'],['noiseSlider','noise']]) $(id).addEventListener('input', () => {
    if (state.mode !== 'demo') return;
    const site = selectedStation(); site.base[key] = Number($(id).value); setSlidersToBase();
    document.querySelectorAll('.preset[data-preset]').forEach((button) => button.classList.remove('active'));
    simulateAll();
  });
  window.addEventListener('resize', () => drawChart(selectedStation()));
  setInterval(() => { $('clock').textContent = new Date().toLocaleString('vi-VN'); if (state.mode === 'mqtt') renderFleet(); }, 1000);
  renderIncidents(); setMode('demo'); setSlidersToBase(); simulateAll(); state.timer = setInterval(simulateAll, 3000);
})();
