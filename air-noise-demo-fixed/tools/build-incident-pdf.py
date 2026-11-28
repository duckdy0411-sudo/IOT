from pathlib import Path
import json
from datetime import datetime, timezone, timedelta
from xml.sax.saxutils import escape
from reportlab.pdfgen import canvas
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.colors import HexColor, white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.pagesizes import A4

root = Path(__file__).resolve().parent.parent
identifier = '45379590-a115-4026-9e5e-cb67dc735277'
events = [json.loads(line) for line in (root / 'data/incidents.jsonl').read_text(encoding='utf-8').splitlines() if line.strip()]
opened = next(e for e in events if e.get('id') == identifier and e.get('type') == 'incident_open')
closed = next(e for e in events if e.get('incidentId') == identifier and e.get('type') == 'incident_recovered')
assert opened['node'] == closed['node'] == 'N01'
tz = timezone(timedelta(hours=7))
def time(value):
    return datetime.fromtimestamp(value / 1000, tz).strftime('%H:%M:%S %d/%m/%Y')

pdfmetrics.registerFont(TTFont('ArialVN', 'C:/Windows/Fonts/arial.ttf'))
pdfmetrics.registerFont(TTFont('ArialVNBold', 'C:/Windows/Fonts/arialbd.ttf'))
out = root / 'output/pdf/PHIEU-SU-CO-N01.pdf'
out.parent.mkdir(parents=True, exist_ok=True)
body = ParagraphStyle('Body', fontName='ArialVN', fontSize=10.5, leading=16, textColor=HexColor('#243e4b'))
title = ParagraphStyle('Title', parent=body, fontName='ArialVNBold', fontSize=22, leading=28, textColor=HexColor('#086b60'))
sub = ParagraphStyle('Sub', parent=body, fontName='ArialVNBold', fontSize=12, leading=18)
small = ParagraphStyle('Small', parent=body, fontSize=9, leading=14)
def p(text, style=body):
    return Paragraph(escape(str(text)), style)

rows = [
    ('Trạm', 'N01 - Khu dân cư gần đường lớn'),
    ('Mã sự cố', identifier),
    ('Bắt đầu theo dõi đỏ', time(opened['startedAt'])),
    ('Mở cảnh báo', time(opened['at'])),
    ('Đỉnh trong sự cố', str(closed['peak']) + ' dB* mô phỏng'),
    ('Mốc tham chiếu', str(opened['limit']) + ' dB'),
    ('Bắt đầu về xanh', time(closed['recoveredAt'])),
    ('Xác nhận phục hồi', time(closed['at'])),
    ('Trạng thái', 'Đã phục hồi'),
    ('Gián đoạn dữ liệu', 'Có' if closed.get('interrupted') else 'Không ghi nhận'),
    ('Thời gian sự kiện', 'Không đủ dữ liệu' if closed.get('interrupted') else str(round(closed['durationMs'] / 1000, 3)) + ' giây'),
]
story = [p('NOISEWATCH', sub), Spacer(1, 9), p('PHIẾU SỰ CỐ TIẾNG ỒN', title), Spacer(1, 10), p('Bản minh chứng từ journal sự cố - giờ Việt Nam'), Spacer(1, 20)]
table = Table([[p(a, sub), p(b)] for a, b in rows], colWidths=[174, 337], hAlign='LEFT')
table.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'TOP'), ('BACKGROUND', (0, 0), (0, -1), HexColor('#edf6f3')), ('LINEBELOW', (0, 0), (-1, -1), .5, HexColor('#cfddd9')), ('LEFTPADDING', (0, 0), (-1, -1), 11), ('RIGHTPADDING', (0, 0), (-1, -1), 11), ('TOPPADDING', (0, 0), (-1, -1), 10), ('BOTTOMPADDING', (0, 0), (-1, -1), 10)]))
story += [table, Spacer(1, 22), p('Xác nhận thông báo', sub), p('Telegram Bot API đã chấp nhận tin đỏ và tin phục hồi cho cùng mã sự cố. Người dùng đã cung cấp ảnh nhận đủ hai tin trong cuộc trò chuyện Telegram trên máy tính.'), Spacer(1, 13), p('Giới hạn sử dụng', sub), p('Dữ liệu được mô phỏng bằng Wokwi, chưa hiệu chuẩn. Phiếu không phải kết quả quan trắc hoặc kết luận vi phạm. Đỉnh của sự cố không phải mức ồn hiện tại.'), Spacer(1, 13), p('Nguồn: data/incidents.jsonl; verification/telegram-n01-1795778042033.json. PDF tạo trực tiếp từ dữ liệu lưu, không phải bằng chứng đã thao tác nút In/PDF trên trình duyệt.', small)]
def footer(c, doc):
    c.setFont('ArialVN', 8)
    c.setFillColor(HexColor('#58716e'))
    c.drawString(42, 24, 'NoiseWatch | Minh chứng mô phỏng | 27/11/2026')
    c.drawRightString(A4[0] - 42, 24, str(doc.page))

SimpleDocTemplate(str(out), pagesize=A4, rightMargin=42, leftMargin=42, topMargin=38, bottomMargin=40).build(story, onFirstPage=footer, onLaterPages=footer)
print(out)
