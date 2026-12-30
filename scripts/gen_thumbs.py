#!/usr/bin/env python3
"""Generate the static SVG artwork used by the seed projects.

Run from the repository root: python3 scripts/gen_thumbs.py
The thumbnails are plain SVG (no external assets) so they stay crisp at any size.
"""
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "public" / "thumbs"
OUT.mkdir(parents=True, exist_ok=True)
SANS = "Arial, Helvetica, sans-serif"
MONO = "Courier New, Courier, monospace"


def svg(body, w=800, h=500):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" '
        f'viewBox="0 0 {w} {h}" role="img">\n{body}\n</svg>\n'
    )


def txt(x, y, value, size=14, fill="#0F172A", weight=700, family=SANS, anchor="start", spacing=None, opacity=None):
    extra = f' letter-spacing="{spacing}"' if spacing is not None else ""
    extra += f' opacity="{opacity}"' if opacity is not None else ""
    value = (
        str(value)
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )
    return f'<text x="{x}" y="{y}" font-family="{family}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}"{extra}>{value}</text>'


def rr(x, y, w, h, r, fill, stroke="none", sw=1, opacity=None):
    extra = f' opacity="{opacity}"' if opacity is not None else ""
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{extra}/>'


def write(name, body):
    (OUT / f"{name}.svg").write_text(svg(body), encoding="utf-8")


# ---------------------------------------------------------------------------
# 1. CampusLoop — campus room booking
# ---------------------------------------------------------------------------
def campusloop():
    b = []
    b.append('<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#082B52"/><stop offset="0.55" stop-color="#0F4C81"/><stop offset="1" stop-color="#1C94C7"/></linearGradient></defs>')
    b.append('<rect width="800" height="500" fill="url(#bg)"/>')
    b.append('<circle cx="720" cy="80" r="180" fill="#38BDF8" opacity="0.12"/>')
    b.append('<circle cx="90" cy="450" r="170" fill="#0B2545" opacity="0.35"/>')
    b.append(rr(92, 76, 632, 470, 16, "#0A1F3B", opacity="0.25"))
    b.append(rr(82, 62, 650, 470, 16, "#F8FAFC"))
    b.append(rr(82, 62, 650, 46, 16, "#FFFFFF"))
    b.append(rr(82, 90, 650, 18, 0, "#FFFFFF"))
    b.append('<line x1="82" y1="108" x2="732" y2="108" stroke="#E2E8F0"/>')
    for i, c in enumerate(["#EF4444", "#F59E0B", "#10B981"]):
        b.append(f'<circle cx="{112 + i * 22}" cy="85" r="6" fill="{c}"/>')
    b.append(rr(190, 72, 330, 26, 13, "#F1F5F9"))
    b.append(txt(355, 89, "campusloop.binus.ac.id", 11, "#64748B", 700, MONO, "middle"))
    b.append(rr(560, 68, 142, 34, 17, "#E0F2FE"))
    b.append(txt(631, 89, "SMART BOOKING", 9, "#0F4C81", 800, SANS, "middle", "1"))
    b.append(txt(116, 158, "Ruang Belajar · Lantai 4", 21, "#0F172A", 800))
    b.append(rr(584, 136, 110, 30, 15, "#ECFDF5", "#A7F3D0"))
    b.append('<circle cx="603" cy="151" r="4" fill="#10B981"/>')
    b.append(txt(616, 155, "LIVE", 10, "#047857", 800, SANS, spacing="1"))
    rooms = [
        (116, 184, "#ECFDF5", "#A7F3D0", "#065F46", "R.402", "Tersedia · 6 kursi", "#047857"),
        (302, 184, "#EFF6FF", "#BFDBFE", "#0F4C81", "R.405", "Tersedia · 4 kursi", "#0369A1"),
        (116, 286, "#FEF2F2", "#FECACA", "#991B1B", "R.403", "Penuh · s/d 14:00", "#B91C1C"),
        (302, 286, "#F8FAFC", "#E2E8F0", "#334155", "R.408", "Tersedia · Diskusi", "#475569"),
    ]
    for x, y, fill, stroke, tcol, title, sub, scol in rooms:
        b.append(rr(x, y, 170, 86, 12, fill, stroke))
        b.append(txt(x + 16, y + 34, title, 17, tcol, 800))
        b.append(txt(x + 16, y + 58, sub, 11, scol, 700))
    b.append(rr(492, 176, 204, 204, 14, "#0D1829"))
    b.append(txt(512, 204, "OKUPANSI", 9, "#7DD3FC", 700, MONO, spacing="1.5"))
    b.append(txt(510, 244, "78%", 34, "#FFFFFF", 800))
    b.append(txt(512, 264, "Ready · Gedung A", 10, "#34D399", 700))
    bars = [(512, 36, 16, "#38BDF8"), (536, 50, 16, "#10B981"), (560, 28, 16, "#0EA5E9"), (584, 62, 16, "#F59E0B"), (608, 44, 16, "#10B981"), (632, 68, 16, "#38BDF8"), (656, 54, 16, "#10B981")]
    for x, h, w, c in bars:
        b.append(rr(x, 364 - h, w, h, 3, c))
    write("campusloop", "\n".join(b))


def campusloop_2():
    b = ['<rect width="800" height="500" fill="#EEF5FB"/>']
    b.append(rr(54, 44, 692, 412, 18, "#FFFFFF", "#E2E8F0"))
    b.append(txt(86, 96, "Jadwal Reservasi · Minggu Ini", 22, "#0F172A", 800))
    b.append(txt(86, 120, "Gedung A · Lantai 4 · 6 ruang aktif", 12, "#64748B", 600))
    b.append(rr(612, 76, 102, 30, 15, "#E0F2FE"))
    b.append(txt(663, 96, "MINGGU 48", 9, "#0F4C81", 800, SANS, "middle", "1"))
    cols = ["Sen", "Sel", "Rab", "Kam", "Jum"]
    for i, c in enumerate(cols):
        b.append(txt(236 + i * 96, 166, c, 11, "#64748B", 700, MONO, "middle"))
    rows = [("R.402", "#DCFCE7", "#047857"), ("R.405", "#DBEAFE", "#0F4C81"), ("R.403", "#FEF3C7", "#B45309"), ("R.408", "#EDE9FE", "#6D28D9")]
    for r, (name, col, ink) in enumerate(rows):
        y = 186 + r * 58
        b.append(txt(90, y + 24, name, 13, "#334155", 800))
        for c in range(5):
            x = 174 + c * 96
            b.append(rr(x, y, 86, 42, 8, "#F8FAFC", "#E2E8F0"))
            if (r + c) % 3 != 0:
                b.append(rr(x + 5, y + 5, 58 + ((r * 7 + c * 11) % 18), 32, 6, col))
                b.append(txt(x + 14, y + 25, ["09.00", "11.00", "13.00", "15.30"][(r + c) % 4], 9, ink, 700, MONO))
    write("campusloop-2", "\n".join(b))


def campusloop_3():
    b = ['<rect width="800" height="500" fill="#0B2545"/>']
    b.append('<circle cx="120" cy="420" r="200" fill="#0F4C81" opacity="0.5"/>')
    b.append('<circle cx="700" cy="80" r="160" fill="#1C94C7" opacity="0.3"/>')
    b.append(txt(72, 86, "Peta Okupansi · Lantai 4", 23, "#FFFFFF", 800))
    b.append(txt(72, 110, "Diperbarui real-time dari sensor ruang", 12, "#BAE6FD", 600))
    rooms = [(72, 150, 210, 132, "#10B981", "R.402", "78% penuh"), (300, 150, 160, 132, "#38BDF8", "R.405", "44% penuh"), (478, 150, 118, 132, "#F59E0B", "R.403", "100% penuh"), (614, 150, 114, 132, "#64748B", "R.408", "22% penuh"), (72, 300, 268, 118, "#0EA5E9", "LAB CSSE", "54% penuh"), (358, 300, 370, 118, "#10B981", "AUDITORIUM", "31% penuh")]
    for x, y, w, h, c, name, sub in rooms:
        b.append(rr(x, y, w, h, 14, c, opacity="0.9"))
        b.append(txt(x + 18, y + 38, name, 18, "#FFFFFF", 800))
        b.append(txt(x + 18, y + 62, sub, 11, "#F8FAFC", 700, MONO))
    b.append(txt(72, 460, "Legenda:", 10, "#94A3B8", 700, MONO))
    for i, c in enumerate(["#10B981", "#38BDF8", "#F59E0B", "#64748B"]):
        b.append(f'<circle cx="{168 + i * 94}" cy="456" r="6" fill="{c}"/>')
        b.append(txt(180 + i * 94, 460, ["Lengang", "Sedang", "Penuh", "Tutup"][i], 10, "#CBD5E1", 700, MONO))
    write("campusloop-3", "\n".join(b))


# ---------------------------------------------------------------------------
# 2. Selarasa — campus canteen pre-order
# ---------------------------------------------------------------------------
def selarasa():
    b = ['<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B4430B"/><stop offset="0.55" stop-color="#EA7A14"/><stop offset="1" stop-color="#FDBA74"/></linearGradient></defs>', '<rect width="800" height="500" fill="url(#bg)"/>']
    b.append('<circle cx="660" cy="420" r="170" fill="#FFF7ED" opacity="0.16"/>')
    b.append('<circle cx="100" cy="70" r="130" fill="#9A3412" opacity="0.3"/>')
    b.append('<g transform="rotate(-5 312 260)">')
    b.append(rr(150, 66, 320, 390, 34, "#0F172A", opacity="0.25"))
    b.append(rr(142, 54, 320, 390, 34, "#FFF7ED"))
    b.append(rr(270, 70, 64, 12, 6, "#0F172A"))
    b.append(txt(170, 122, "ANTREAN AKTIF", 11, "#C2410C", 800, SANS, spacing="1.5"))
    b.append(rr(166, 140, 272, 94, 18, "#F59E0B"))
    b.append('<circle cx="260" cy="220" r="60" fill="#FDBA74" opacity="0.5"/>')
    b.append(txt(186, 196, "#A-14", 37, "#FFFFFF", 800))
    b.append(txt(188, 220, "Siap dalam ~4 mnt", 12, "#FFF7ED", 700))
    b.append(rr(354, 168, 64, 24, 12, "#FFFFFF"))
    b.append(txt(386, 184, "PANAS", 8, "#B45309", 800, SANS, "middle", "1"))
    for i, (w, c) in enumerate([(54, "#F59E0B"), (34, "#FDBA74"), (182, "#E2E8F0")]):
        x = 168 + [0, 62, 104][i]
        b.append(rr(x, 252, w, 7, 3, c))
    b.append(rr(158, 278, 288, 136, 16, "#FFFFFF", "#FED7AA"))
    b.append(rr(174, 294, 76, 76, 12, "#F59E0B"))
    b.append('<circle cx="212" cy="332" r="20" fill="#FFF7ED"/><circle cx="212" cy="332" r="10" fill="#F59E0B"/>')
    b.append(txt(266, 324, "Nasi Gila Kampus", 14, "#0F172A", 800))
    b.append(txt(266, 343, "Pedas sedang · Telur", 10, "#64748B", 600))
    b.append(txt(266, 365, "Rp 18k", 12, "#B45309", 800, MONO))
    b.append('</g>')
    b.append('<g transform="rotate(7 600 260)">')
    b.append(rr(464, 84, 260, 372, 30, "#0F172A", opacity="0.22"))
    b.append(rr(456, 72, 260, 372, 30, "#FFFBF5"))
    b.append(txt(482, 118, "Kantin Kampus", 17, "#0F172A", 800))
    b.append(txt(482, 136, "Pesanan hari ini", 10, "#64748B", 600))
    for i, (dish, price, col) in enumerate([("Katsu Bowl", "Rp 22k", "#F97316"), ("Es Matcha", "Rp 14k", "#10B981"), ("Mie Ayam", "Rp 16k", "#F59E0B")]):
        y = 158 + i * 70
        b.append(rr(478, y, 216, 56, 14, "#FFFFFF", "#F1F5F9"))
        b.append(f'<circle cx="508" cy="{y + 28}" r="18" fill="{col}" opacity="0.18"/>')
        b.append(f'<circle cx="508" cy="{y + 28}" r="9" fill="{col}"/>')
        b.append(txt(536, y + 25, dish, 12, "#0F172A", 800))
        b.append(txt(536, y + 41, price, 10, "#B45309", 700, MONO))
        b.append('<path d="M674 20 l8 8 -8 8" transform="translate(0 ' + str(y - 6) + ')" fill="none" stroke="#94A3B8" stroke-width="2"/>')
    b.append(rr(484, 382, 86, 26, 13, "#0F4C81"))
    b.append(txt(527, 399, "TENANT 12", 8, "#FFFFFF", 800, SANS, "middle", "1"))
    b.append('</g>')
    write("selarasa", "\n".join(b))


def selarasa_2():
    b = ['<rect width="800" height="500" fill="#FFF4E6"/>']
    b.append(rr(56, 46, 688, 408, 20, "#FFFFFF", "#FED7AA"))
    b.append(txt(88, 100, "Pesanan Saya", 24, "#0F172A", 800))
    b.append(txt(88, 124, "Lacak antrean dan ambil di kantin", 12, "#64748B", 600))
    b.append(rr(88, 146, 624, 108, 18, "#F59E0B"))
    b.append(txt(114, 188, "Pesanan #A-14", 22, "#FFFFFF", 800))
    b.append(txt(114, 212, "Nasi Gila Kampus · Kantin Utama · Rp 18k", 12, "#FFF7ED", 700))
    b.append(rr(566, 176, 122, 42, 21, "#FFFFFF"))
    b.append(txt(627, 202, "4 MENIT LAGI", 10, "#B45309", 800, SANS, "middle", "1"))
    for i, (t, s, c) in enumerate([("Diterima", "11:24", "#10B981"), ("Dimasak", "11:26", "#F59E0B"), ("Siap diambil", "11:30", "#94A3B8")]):
        x = 90 + i * 208
        b.append(f'<circle cx="{x + 18}" cy="304" r="18" fill="{c}" opacity="0.16"/>')
        b.append(f'<circle cx="{x + 18}" cy="304" r="8" fill="{c}"/>')
        b.append(txt(x + 46, 300, t, 14, "#0F172A", 800))
        b.append(txt(x + 46, 318, s, 10, "#64748B", 700, MONO))
        if i < 2:
            b.append(f'<line x1="{x + 130}" y1="304" x2="{x + 196}" y2="304" stroke="#E2E8F0" stroke-width="3" stroke-dasharray="6 6"/>')
    b.append(rr(88, 358, 624, 66, 14, "#F8FAFC", "#E2E8F0"))
    b.append(txt(110, 396, "Tunjukkan kode QR di meja pengambilan", 12, "#64748B", 600))
    b.append(rr(592, 372, 98, 38, 10, "#0F4C81"))
    b.append(txt(641, 396, "Lihat QR", 11, "#FFFFFF", 800, SANS, "middle"))
    write("selarasa-2", "\n".join(b))


def selarasa_3():
    b = ['<rect width="800" height="500" fill="#0F172A"/>']
    b.append(rr(60, 46, 680, 408, 20, "#FFFBF5"))
    b.append(txt(88, 98, "Telusuri Kantin", 24, "#0F172A", 800))
    b.append(rr(88, 118, 624, 40, 12, "#F1F5F9"))
    b.append('<circle cx="112" cy="138" r="7" fill="none" stroke="#94A3B8" stroke-width="2"/><line x1="117" y1="143" x2="123" y2="149" stroke="#94A3B8" stroke-width="2"/>')
    b.append(txt(136, 142, "Cari menu atau tenant...", 12, "#94A3B8", 600))
    items = [("Kantin Utama", "24 menu · buka s/d 17.00", "#F59E0B"), ("Kantin Barat", "18 menu · buka s/d 16.00", "#10B981"), ("Kopi CSSE", "12 menu · buka s/d 18.00", "#0EA5E9"), ("Dapur Sehat", "16 menu · buka s/d 15.00", "#F97316")]
    for i, (name, sub, col) in enumerate(items):
        x = 88 + (i % 2) * 316
        y = 180 + (i // 2) * 124
        b.append(rr(x, y, 304, 108, 16, "#FFFFFF", "#E2E8F0"))
        b.append(rr(x + 14, y + 14, 80, 80, 12, col, opacity="0.18"))
        b.append(f'<circle cx="{x + 54}" cy="{y + 54}" r="22" fill="{col}"/>')
        b.append(txt(x + 108, y + 48, name, 15, "#0F172A", 800))
        b.append(txt(x + 108, y + 68, sub, 10, "#64748B", 600))
        b.append(txt(x + 108, y + 90, "BUKA", 9, "#047857", 800, MONO, spacing="1"))
    write("selarasa-3", "\n".join(b))


# ---------------------------------------------------------------------------
# 3. Lumen — 2D light puzzle game
# ---------------------------------------------------------------------------
def lumen():
    b = ['<defs><radialGradient id="g" cx="0.55" cy="0.45" r="0.7"><stop offset="0" stop-color="#1B2559"/><stop offset="1" stop-color="#090D16"/></radialGradient></defs>', '<rect width="800" height="500" fill="url(#g)"/>']
    for i in range(28):
        x = 40 + (i * 137) % 720
        y = 30 + (i * 83) % 430
        b.append(f'<circle cx="{x}" cy="{y}" r="{1 + (i % 3) * 0.7}" fill="#E0F2FE" opacity="{0.25 + (i % 4) * 0.12}"/>')
    for r in (72, 132, 194):
        b.append(f'<circle cx="382" cy="258" r="{r}" fill="none" stroke="#38BDF8" stroke-opacity="0.22" stroke-width="1.5"/>')
    b.append('<circle cx="382" cy="258" r="38" fill="#F59E0B" opacity="0.16"/><circle cx="382" cy="258" r="15" fill="#FDE047"/>')
    b.append('<polyline points="118,384 228,176 538,416 614,268" fill="none" stroke="#7DD3FC" stroke-opacity="0.35" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/>')
    b.append('<polyline points="118,384 228,176 538,416 614,268" fill="none" stroke="#FDE047" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>')
    b.append('<polygon points="228,176 298,316 198,308" fill="#38BDF8" opacity="0.5"/>')
    b.append('<g transform="translate(614 268)"><circle r="38" fill="#F59E0B" opacity="0.16"/><rect x="-17" y="-17" width="34" height="34" rx="8" transform="rotate(45)" fill="#FDE047" stroke="#FFF7ED" stroke-width="3"/></g>')
    b.append(rr(60, 42, 114, 30, 15, "#0F172A", "#38BDF8", 1.2, "0.85"))
    b.append(txt(117, 62, "STAGE 04", 10, "#7DD3FC", 800, SANS, "middle", "1"))
    b.append(rr(602, 414, 138, 32, 16, "#0F172A", "#F59E0B", 1.2, "0.9"))
    b.append(txt(671, 435, "PRISM · 92%", 10, "#FDE047", 800, SANS, "middle", "1"))
    b.append('<circle cx="88" cy="318" r="8" fill="#FDE047" opacity="0.9"/><circle cx="88" cy="318" r="20" fill="#FDE047" opacity="0.15"/>')
    write("lumen", "\n".join(b))


def lumen_2():
    b = ['<rect width="800" height="500" fill="#0B1226"/>']
    b.append(txt(68, 88, "Pilih Jalur Cahaya", 24, "#FFFFFF", 800))
    b.append(txt(68, 112, "Putar prisma untuk mencapai target", 12, "#94A3B8", 600))
    for i in range(9):
        for j in range(5):
            x, y = 68 + i * 76, 152 + j * 62
            b.append(rr(x, y, 68, 54, 10, "#111C3D", "#24365F"))
            if (i, j) in [(1, 1), (4, 3), (7, 1)]:
                b.append(f'<rect x="{x + 18}" y="{y + 9}" width="32" height="32" rx="6" transform="rotate(45 {x + 34} {y + 27})" fill="#38BDF8" opacity="0.9"/>')
            if (i, j) == (5, 2):
                b.append(f'<circle cx="{x + 34}" cy="{y + 27}" r="14" fill="#FDE047"/>')
            if (i, j) == (2, 3):
                b.append(f'<rect x="{x + 20}" y="{y + 9}" width="28" height="36" rx="5" fill="#F59E0B"/>')
    b.append('<polyline points="102,179 254,241 558,365 634,303 710,179" fill="none" stroke="#FDE047" stroke-width="4" stroke-linejoin="round" stroke-dasharray="12 9"/>')
    write("lumen-2", "\n".join(b))


def lumen_3():
    b = ['<rect width="800" height="500" fill="#090D16"/>']
    b.append('<circle cx="400" cy="220" r="190" fill="#F59E0B" opacity="0.12"/>')
    b.append('<circle cx="400" cy="220" r="120" fill="none" stroke="#FDE047" stroke-opacity="0.4" stroke-width="2"/>')
    b.append('<g transform="translate(400 220)"><rect x="-52" y="-52" width="104" height="104" rx="20" transform="rotate(45)" fill="#FDE047"/><rect x="-28" y="-28" width="56" height="56" rx="12" transform="rotate(45)" fill="#FFF7ED"/></g>')
    b.append(txt(400, 372, "LEVEL SELESAI", 30, "#FFFFFF", 800, SANS, "middle", "2"))
    b.append(txt(400, 402, "Cahaya mencapai prisma pada percobaan ke-3", 13, "#94A3B8", 600, SANS, "middle"))
    b.append(rr(314, 430, 172, 44, 22, "#F59E0B"))
    b.append(txt(400, 458, "LANJUT STAGE 05", 11, "#0F172A", 800, SANS, "middle", "1"))
    write("lumen-3", "\n".join(b))


# ---------------------------------------------------------------------------
# 4. RuangAkses — accessible campus route guide
# ---------------------------------------------------------------------------
def ruangakses():
    b = ['<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#064E3B"/><stop offset="0.6" stop-color="#0F766E"/><stop offset="1" stop-color="#10B981"/></linearGradient></defs>', '<rect width="800" height="500" fill="url(#g)"/>']
    for x in range(0, 801, 100):
        b.append(f'<line x1="{x}" y1="0" x2="{x}" y2="500" stroke="#A7F3D0" stroke-opacity="0.10"/>')
    for y in range(0, 501, 100):
        b.append(f'<line x1="0" y1="{y}" x2="800" y2="{y}" stroke="#A7F3D0" stroke-opacity="0.10"/>')
    b.append(rr(66, 56, 112, 28, 14, "#ECFDF5"))
    b.append('<circle cx="84" cy="70" r="4" fill="#10B981"/>')
    b.append(txt(96, 74, "Lift Aktif", 10, "#065F46", 800))
    b.append(rr(190, 56, 112, 28, 14, "#ECFDF5"))
    b.append('<circle cx="208" cy="70" r="4" fill="#0EA5E9"/>')
    b.append(txt(220, 74, "Jalur Ramp", 10, "#065F46", 800))
    for x, y, w, h, label in [(80, 100, 150, 80, "GEDUNG A"), (250, 100, 190, 80, "LAB CSSE"), (80, 250, 160, 110, "PERPUS")]:
        b.append(rr(x, y, w, h, 12, "#064E3B", "#6EE7B7", 1.5, "0.65"))
        b.append(txt(x + w / 2, y + h / 2 + 4, label, 11, "#A7F3D0", 800, SANS, "middle", "1"))
    b.append('<polyline points="152,300 152,362 430,362 430,312 500,312" fill="none" stroke="#D1FAE5" stroke-opacity="0.35" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>')
    b.append('<polyline points="152,300 152,362 430,362 430,312 500,312" fill="none" stroke="#D1FAE5" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')
    b.append('<circle cx="158" cy="300" r="16" fill="#D1FAE5"/><circle cx="158" cy="300" r="8" fill="#059669"/><circle cx="158" cy="300" r="30" fill="#D1FAE5" opacity="0.15"/>')
    b.append(rr(500, 262, 190, 100, 14, "#064E3B", "#6EE7B7", 1.5, "0.9"))
    b.append('<circle cx="588" cy="262" r="18" fill="#F59E0B" stroke="#FFF7ED" stroke-width="4"/>')
    b.append(txt(595, 318, "AUDITORIUM", 11, "#D1FAE5", 800, SANS, "middle", "1"))
    b.append(txt(595, 338, "Akses ramp · 120 m", 9, "#6EE7B7", 700, MONO, "middle"))
    b.append(rr(580, 404, 170, 52, 14, "#0F172A", opacity="0.75"))
    b.append(txt(598, 426, "RUTE AKTIF", 9, "#6EE7B7", 800, MONO, spacing="1"))
    b.append(txt(598, 444, "Perpustakaan → Auditorium", 10, "#FFFFFF", 700))
    write("ruangakses", "\n".join(b))


def ruangakses_2():
    b = ['<rect width="800" height="500" fill="#F0FDF4"/>']
    b.append(rr(56, 46, 688, 408, 20, "#FFFFFF", "#BBF7D0"))
    b.append(txt(86, 96, "Panduan Rute Aksesibel", 23, "#064E3B", 800))
    b.append(txt(86, 120, "Perpustakaan → Auditorium · 120 m · 3 menit", 12, "#047857", 600))
    steps = [("1", "Gunakan Lift A", "Dari Perpustakaan lantai 2 ke lantai 1", "#10B981"), ("2", "Ikuti Jalur Ramp", "Ramp landai di sisi timur Gedung A", "#0EA5E9"), ("3", "Masuk Auditorium", "Pintu otomatis di sisi kanan panggung", "#F59E0B")]
    for i, (n, t, s, c) in enumerate(steps):
        y = 154 + i * 88
        b.append(rr(86, y, 628, 72, 14, "#F8FAFC", "#E2E8F0"))
        b.append(f'<circle cx="126" cy="{y + 36}" r="18" fill="{c}"/>')
        b.append(txt(126, y + 41, n, 15, "#FFFFFF", 800, SANS, "middle"))
        b.append(txt(160, y + 31, t, 15, "#0F172A", 800))
        b.append(txt(160, y + 50, s, 11, "#64748B", 600))
        b.append(txt(686, y + 40, "TERBUKA", 9, "#047857", 800, MONO, "end", "1"))
    write("ruangakses-2", "\n".join(b))


def ruangakses_3():
    b = ['<rect width="800" height="500" fill="#064E3B"/>']
    b.append(txt(64, 86, "Status Fasilitas Kampus", 24, "#FFFFFF", 800))
    b.append(txt(64, 110, "Data aksesibilitas terverifikasi pengelola gedung", 12, "#A7F3D0", 600))
    items = [("Lift A · Gedung A", "Aktif · kapasitas 8 orang", "#10B981"), ("Ramp Timur", "Landai 6° · lebar 140 cm", "#38BDF8"), ("Toilet Aksesibel Lt. 1", "Aktif · dekat lobi", "#10B981"), ("Lift B · Lab CSSE", "Perawatan · s/d 14.00", "#F59E0B")]
    for i, (name, sub, c) in enumerate(items):
        x = 64 + (i % 2) * 342
        y = 146 + (i // 2) * 138
        b.append(rr(x, y, 326, 118, 16, "#0B5A4C", "#2DD4BF", 1, "0.75"))
        b.append(f'<circle cx="{x + 34}" cy="{y + 36}" r="10" fill="{c}"/>')
        b.append(txt(x + 56, y + 41, name, 15, "#FFFFFF", 800))
        b.append(txt(x + 24, y + 76, sub, 11, "#A7F3D0", 600))
        b.append(txt(x + 24, y + 98, "DIPERBARUI HARI INI", 9, "#6EE7B7", 700, MONO, spacing="1"))
    write("ruangakses-3", "\n".join(b))


# ---------------------------------------------------------------------------
# 5. Shortcut — neon arcade racer
# ---------------------------------------------------------------------------
def shortcut():
    b = ['<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070B1E"/><stop offset="0.65" stop-color="#141A3A"/><stop offset="1" stop-color="#3B1D4A"/></linearGradient></defs>', '<rect width="800" height="500" fill="url(#sky)"/>']
    for i in range(18):
        x = 30 + (i * 149) % 760
        y = 20 + (i * 67) % 170
        b.append(f'<circle cx="{x}" cy="{y}" r="1.4" fill="#E0F2FE" opacity="0.55"/>')
    b.append('<circle cx="400" cy="170" r="112" fill="#F59E0B" opacity="0.14"/><circle cx="400" cy="170" r="68" fill="#FB923C" opacity="0.45"/>')
    for i in range(7):
        b.append(f'<rect x="0" y="{318 + i * 28}" width="800" height="10" fill="#0B1028"/>')
    b.append('<polygon points="330,0 470,0 456,110 344,110" fill="#090D16"/>')
    for i in range(4):
        w = 46 - i * 9
        b.append(f'<rect x="{400 - w / 2}" y="{150 + i * 46}" width="{w}" height="14" fill="#FDE047" opacity="0.85"/>')
    b.append('<polygon points="400,158 540,500 260,500" fill="#0B1226"/>')
    b.append('<line x1="0" y1="336" x2="800" y2="236" stroke="#22D3EE" stroke-width="3"/><line x1="800" y1="336" x2="0" y2="236" stroke="#22D3EE" stroke-width="3"/>')
    b.append('<line x1="0" y1="390" x2="800" y2="390" stroke="#0E7490" stroke-width="3"/><line x1="0" y1="446" x2="800" y2="446" stroke="#0E7490" stroke-width="3"/>')
    b.append('<polygon points="400,158 412,500 388,500" fill="#FDE047" opacity="0.45"/>')
    b.append('<polygon points="400,372 448,470 400,448 352,470" fill="#38BDF8"/>')
    b.append('<polygon points="400,388 426,452 400,440 374,452" fill="#FDE047"/>')
    b.append('<polygon points="400,280 430,340 500,408 470,410 400,356" fill="#F59E0B" opacity="0.85"/>')
    for x in (198, 602):
        b.append(f'<rect x="{x - 4}" y="330" width="8" height="52" rx="4" fill="#1E293B"/><circle cx="{x}" cy="330" r="7" fill="#22D3EE" opacity="0.9"/>')
    b.append(rr(54, 40, 128, 40, 10, "#0B1226", "#38BDF8", 1.2, "0.9"))
    b.append(txt(68, 68, "218", 22, "#7DD3FC", 800))
    b.append(txt(118, 67, "KM/H", 9, "#38BDF8", 800, MONO))
    b.append(rr(586, 40, 160, 36, 18, "#0B1226", "#F59E0B", 1.2, "0.9"))
    b.append(txt(666, 63, "LAP 2/3 · 01:14", 10, "#FDE047", 800, MONO, "middle"))
    write("shortcut", "\n".join(b))


def shortcut_2():
    b = ['<rect width="800" height="500" fill="#090D16"/>']
    b.append(rr(160, 54, 480, 392, 24, "#0B1226", "#1E293B"))
    b.append(txt(190, 94, "SIRKUIT KAMPUS · MALAM", 11, "#38BDF8", 800, MONO, spacing="1"))
    b.append(txt(190, 122, "Lap 2 / 3", 23, "#FFFFFF", 800))
    b.append('<path d="M240 356 C 200 300, 250 220, 340 210 C 430 200, 450 280, 520 280 C 590 280, 600 190, 530 170 C 450 148, 380 150, 320 160 C 240 172, 210 220, 230 270" fill="none" stroke="#1E3A5F" stroke-width="20" stroke-linecap="round"/>')
    b.append('<path d="M240 356 C 200 300, 250 220, 340 210 C 430 200, 450 280, 520 280 C 590 280, 600 190, 530 170 C 450 148, 380 150, 320 160" fill="none" stroke="#22D3EE" stroke-width="4" stroke-linecap="round" stroke-dasharray="14 12"/>')
    b.append('<circle cx="240" cy="356" r="14" fill="#FDE047"/><circle cx="240" cy="356" r="28" fill="#FDE047" opacity="0.18"/>')
    b.append('<circle cx="530" cy="170" r="8" fill="#38BDF8"/><circle cx="420" cy="283" r="8" fill="#F59E0B"/>')
    b.append(txt(190, 420, "POSISI 1 / 6", 10, "#FDE047", 800, MONO))
    b.append(txt(610, 420, "BEST 00:58", 10, "#7DD3FC", 800, MONO, "end"))
    write("shortcut-2", "\n".join(b))


def shortcut_3():
    b = ['<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#141A3A"/><stop offset="1" stop-color="#3B1D4A"/></linearGradient></defs>', '<rect width="800" height="500" fill="url(#g)"/>']
    b.append(txt(64, 88, "GARASI", 28, "#FFFFFF", 800))
    b.append(txt(64, 114, "Pilih kendaraan sebelum turun ke lintasan", 12, "#94A3B8", 600))
    for i, (name, top, c1, c2) in enumerate([("Vektor", "218", "#38BDF8", "#0EA5E9"), ("Rampo", "196", "#F59E0B", "#DC2626"), ("Noktah", "204", "#A78BFA", "#6D28D9")]):
        x = 64 + i * 228
        b.append(rr(x, 148, 212, 250, 18, "#0B1226", "#334155", 2 if i == 0 else 1))
        if i == 0:
            b.append(rr(x, 148, 212, 250, 18, "none", "#38BDF8", 2))
        b.append(rr(x + 18, 168, 176, 116, 12, "#111A35"))
        b.append(f'<polygon points="{x + 106},{184} {x + 156},{244} {x + 106},{258} {x + 56},{244}" fill="{c1}"/>')
        b.append(f'<polygon points="{x + 106},{206} {x + 132},{236} {x + 106},{248} {x + 80},{236}" fill="{c2}"/>')
        b.append(f'<rect x="{x + 76}" y="262" width="60" height="8" rx="4" fill="{c1}" opacity="0.7"/>')
        b.append(txt(x + 18, 322, name, 19, "#FFFFFF", 800))
        b.append(txt(x + 18, 344, f"Top speed {top} km/h", 10, "#94A3B8", 700, MONO))
        b.append(rr(x + 18, 360, 98, 24, 12, "#0F4C81" if i else "#F59E0B"))
        b.append(txt(x + 67, 376, "DIPILIH" if i == 0 else "PILIH", 8, "#FFFFFF" if i else "#0F172A", 800, SANS, "middle", "1"))
    write("shortcut-3", "\n".join(b))


# ---------------------------------------------------------------------------
# 6. TrashTalk — AI waste classification
# ---------------------------------------------------------------------------
def trashtalk():
    b = ['<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#082F2F"/><stop offset="0.6" stop-color="#0B4A45"/><stop offset="1" stop-color="#0F766E"/></linearGradient></defs>', '<rect width="800" height="500" fill="url(#g)"/>']
    b.append('<circle cx="680" cy="80" r="170" fill="#34D399" opacity="0.10"/><circle cx="90" cy="430" r="150" fill="#38BDF8" opacity="0.10"/>')
    b.append(rr(180, 44, 224, 46, 6, "#10B981"))
    b.append(txt(292, 74, "PLASTIK PET · 98.4%", 17, "#042F2E", 800, SANS, "middle", "1"))
    b.append(rr(222, 110, 140, 316, 4, "#34D399", "none", 0, "0.18"))
    for x, y, w, h in [(222, 110, 30, 5), (222, 110, 5, 26), (332, 110, 30, 5), (362, 110, 5, 26), (222, 421, 30, 5), (222, 400, 5, 26), (332, 421, 30, 5), (362, 400, 5, 26)]:
        b.append(rr(x, y, w, h, 0, "#6EE7B7"))
    b.append('<rect x="264" y="152" width="58" height="24" rx="6" fill="#38BDF8"/>')
    b.append('<rect x="254" y="176" width="78" height="38" rx="10" fill="#BAE6FD" opacity="0.92"/>')
    b.append('<rect x="262" y="214" width="62" height="178" rx="16" fill="#E0F2FE"/>')
    b.append('<rect x="262" y="276" width="62" height="46" fill="#38BDF8"/>')
    b.append('<rect x="276" y="292" width="34" height="7" rx="3" fill="#FFFFFF" opacity="0.8"/>')
    b.append('<rect x="276" y="332" width="34" height="5" rx="2" fill="#94A3B8" opacity="0.6"/>')
    b.append(rr(490, 162, 236, 252, 18, "#0B1220", "#1E3A5F", 1.5, "0.95"))
    b.append(txt(512, 198, "CONFIDENCE", 11, "#6EE7B7", 800, MONO, spacing="1.5"))
    preds = [("Plastik PET", 0.94, "#34D399"), ("Organik", 0.31, "#F59E0B"), ("Kertas", 0.12, "#38BDF8")]
    for i, (name, val, col) in enumerate(preds):
        y = 232 + i * 54
        b.append(txt(512, y, name, 13, "#F8FAFC", 800))
        b.append(rr(512, y + 12, 188, 10, 5, "#1E293B"))
        b.append(rr(512, y + 12, 188 * val, 10, 5, col))
    b.append(txt(64, 458, "Kamera aktif · deteksi real-time on-device", 10, "#99F6E4", 700, MONO))
    write("trashtalk", "\n".join(b))


def trashtalk_2():
    b = ['<rect width="800" height="500" fill="#F0FDFA"/>']
    b.append(rr(56, 46, 688, 408, 20, "#FFFFFF", "#CCFBF1"))
    b.append(txt(88, 96, "Peta Tempat Sampah · Kampus", 23, "#134E4A", 800))
    b.append(txt(88, 120, "Temukan tong sampah terdekat sesuai jenis limbah", 12, "#0F766E", 600))
    for x, y, w, h, label, col in [(88, 150, 200, 104, "Gedung A", "#0F766E"), (304, 150, 190, 104, "Kantin", "#10B981"), (510, 150, 202, 104, "Lab CSSE", "#0EA5E9"), (88, 270, 300, 134, "Taman Kampus", "#34D399"), (404, 270, 308, 134, "Auditorium", "#F59E0B")]:
        b.append(rr(x, y, w, h, 14, col, opacity="0.14"))
        b.append(txt(x + 18, y + 32, label, 14, "#134E4A", 800))
        for j in range(3):
            b.append(f'<circle cx="{x + 32 + j * 28}" cy="{y + 62}" r="7" fill="{col}" opacity="0.85"/>')
        b.append(txt(x + 18, y + h - 18, "TERSEDIA", 9, "#047857", 800, MONO, spacing="1"))
    b.append('<circle cx="546" cy="196" r="15" fill="#EF4444"/><circle cx="546" cy="196" r="30" fill="#EF4444" opacity="0.2"/>')
    write("trashtalk-2", "\n".join(b))


def trashtalk_3():
    b = ['<rect width="800" height="500" fill="#0B1220"/>']
    b.append(txt(68, 86, "Akurasi Model per Kategori", 24, "#FFFFFF", 800))
    b.append(txt(68, 110, "Evaluasi 1.240 citra · TensorFlow Lite", 12, "#94A3B8", 600))
    data = [("PET", 98, "#34D399"), ("Kertas", 94, "#38BDF8"), ("Organik", 91, "#F59E0B"), ("Kaca", 87, "#A78BFA"), ("Logam", 93, "#2DD4BF"), ("Residu", 82, "#FB7185")]
    for i, (name, val, c) in enumerate(data):
        x = 84 + i * 108
        h = val * 3.1
        b.append(rr(x, 410 - h, 58, h, 8, c))
        b.append(txt(x + 29, 398 - h, f"{val}%", 11, "#E2E8F0", 800, MONO, "middle"))
        b.append(txt(x + 29, 438, name, 10, "#94A3B8", 700, MONO, "middle"))
    b.append('<line x1="68" y1="410" x2="732" y2="410" stroke="#334155"/>')
    write("trashtalk-3", "\n".join(b))


# ---------------------------------------------------------------------------
# Secondary seed projects
# ---------------------------------------------------------------------------
def labslot():
    b = ['<rect width="800" height="500" fill="#E8F1FA"/>']
    b.append(rr(70, 54, 660, 400, 22, "#FFFFFF", "#DCE9F6"))
    b.append(rr(70, 54, 660, 58, 22, "#0F4C81"))
    b.append(rr(70, 92, 660, 20, 0, "#0F4C81"))
    b.append(txt(100, 91, "LabSlot", 20, "#FFFFFF", 800))
    b.append(txt(624, 90, "Jadwal Lab · Ganjil", 11, "#BAE6FD", 700, MONO, "end"))
    for i, (d, n) in enumerate([("Sen", "12"), ("Sel", "13"), ("Rab", "14"), ("Kam", "15"), ("Jum", "16")]):
        x = 100 + i * 120
        active = i == 2
        b.append(rr(x, 138, 104, 56, 12, "#0F4C81" if active else "#F8FAFC", "#E2E8F0"))
        b.append(txt(x + 52, 160, d, 10, "#BAE6FD" if active else "#64748B", 700, MONO, "middle"))
        b.append(txt(x + 52, 182, n, 17, "#FFFFFF" if active else "#0F172A", 800, SANS, "middle"))
    slots = [("08.00–10.00", "Lab Basis Data", "#DBEAFE", "#0F4C81", "Tersedia"), ("10.00–12.00", "Lab Jaringan", "#DCFCE7", "#047857", "Tersedia"), ("13.00–15.00", "Lab RPL", "#FEF3C7", "#B45309", "Penuh"), ("15.00–17.00", "Lab AI", "#EDE9FE", "#6D28D9", "Tersedia")]
    for i, (time, name, fill, ink, status) in enumerate(slots):
        y = 220 + i * 48
        b.append(rr(100, y, 600, 38, 10, fill))
        b.append(txt(116, y + 24, time, 11, ink, 800, MONO))
        b.append(txt(254, y + 24, name, 12, "#0F172A", 800))
        b.append(txt(684, y + 24, status.upper(), 9, ink, 800, MONO, "end", "1"))
    write("labslot", "\n".join(b))


def studiomap():
    b = ['<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0B2545"/><stop offset="1" stop-color="#134074"/></linearGradient></defs>', '<rect width="800" height="500" fill="url(#g)"/>']
    for x in range(0, 801, 50):
        b.append(f'<line x1="{x}" y1="0" x2="{x}" y2="500" stroke="#7DD3FC" stroke-opacity="0.06"/>')
    for y in range(0, 501, 50):
        b.append(f'<line x1="0" y1="{y}" x2="800" y2="{y}" stroke="#7DD3FC" stroke-opacity="0.06"/>')
    b.append(txt(64, 78, "StudioMap", 25, "#FFFFFF", 800))
    b.append(txt(64, 102, "Peta denah studio musik kampus", 12, "#BAE6FD", 600))
    b.append(rr(64, 140, 440, 280, 16, "#0B1B33", "#38BDF8", 1.5))
    for x, y, w, h, c, label in [(90, 166, 160, 100, "#38BDF8", "Studio A"), (268, 166, 210, 100, "#64748B", "Studio B"), (90, 286, 120, 110, "#64748B", "Ruang Tunggu"), (228, 286, 250, 110, "#F59E0B", "Studio C")]:
        b.append(rr(x, y, w, h, 10, c, opacity="0.28"))
        b.append(txt(x + 14, y + 28, label, 12, "#E0F2FE", 800))
    b.append('<circle cx="352" cy="340" r="16" fill="#F59E0B"/><circle cx="352" cy="340" r="34" fill="#F59E0B" opacity="0.22"/>')
    b.append(rr(530, 140, 206, 130, 16, "#0B1B33", "#1E3A5F"))
    b.append(txt(550, 174, "KETERSEDIAAN", 9, "#7DD3FC", 800, MONO, spacing="1"))
    b.append(txt(550, 214, "3 / 5", 32, "#FFFFFF", 800))
    b.append(txt(550, 238, "studio kosong sore ini", 10, "#94A3B8", 600))
    b.append(rr(530, 290, 206, 130, 16, "#F59E0B"))
    b.append(txt(550, 326, "Booking cepat", 15, "#0F172A", 800))
    b.append(txt(550, 350, "Pilih slot dan konfirmasi", 10, "#422006", 600))
    b.append(rr(550, 372, 112, 30, 15, "#0F172A"))
    b.append(txt(606, 391, "PESAN STUDIO", 8, "#FFFFFF", 800, SANS, "middle", "1"))
    write("studiomap", "\n".join(b))


def ecopulse():
    b = ['<rect width="800" height="500" fill="#F0FDF4"/>']
    b.append(rr(62, 48, 676, 404, 22, "#FFFFFF", "#BBF7D0"))
    b.append(txt(92, 98, "EcoPulse", 25, "#14532D", 800))
    b.append(txt(92, 122, "Monitor konsumsi listrik laboratorium kampus", 12, "#15803D", 600))
    b.append(rr(92, 148, 300, 134, 16, "#14532D"))
    b.append(txt(114, 180, "PEMAKAIAN HARI INI", 9, "#86EFAC", 800, MONO, spacing="1"))
    b.append(txt(114, 226, "42.8 kWh", 33, "#FFFFFF", 800))
    b.append(txt(114, 256, "▼ 12% lebih hemat dari kemarin", 10, "#86EFAC", 700, MONO))
    b.append(rr(420, 148, 288, 134, 16, "#DCFCE7"))
    b.append(txt(442, 180, "LAB AKTIF", 9, "#166534", 800, MONO, spacing="1"))
    for i, (name, val, c) in enumerate([("Lab AI", 0.86, "#16A34A"), ("Lab Jaringan", 0.62, "#0EA5E9"), ("Lab RPL", 0.41, "#F59E0B")]):
        y = 202 + i * 26
        b.append(txt(442, y + 9, name, 11, "#14532D", 800))
        b.append(rr(534, y, 120, 8, 4, "#BBF7D0"))
        b.append(rr(534, y, 120 * val, 8, 4, c))
    for i in range(12):
        h = [44, 62, 50, 78, 92, 70, 84, 58, 74, 96, 68, 52][i]
        b.append(rr(94 + i * 50, 426 - h, 28, h, 6, "#16A34A" if i < 11 else "#F59E0B"))
    b.append(txt(92, 442, "Sen", 9, "#64748B", 700, MONO))
    b.append(txt(690, 442, "Sab", 9, "#64748B", 700, MONO, "end"))
    write("ecopulse", "\n".join(b))


def kodekita():
    b = ['<rect width="800" height="500" fill="#0B1220"/>']
    b.append(rr(56, 42, 688, 416, 18, "#111A2E", "#1E3A5F"))
    b.append(rr(56, 42, 180, 416, 18, "#0F172A"))
    b.append(rr(56, 42, 180, 416, 18, "#0F172A"))
    b.append(rr(56, 42, 150, 416, 0, "#0F172A"))
    b.append(txt(82, 86, "KodeKita", 17, "#FFFFFF", 800))
    b.append(txt(82, 105, "Workspace kolaborasi", 8, "#64748B", 700, MONO))
    files = [("index.html", "#38BDF8"), ("style.css", "#F59E0B"), ("app.js", "#FDE047"), ("README.md", "#94A3B8"), ("data.json", "#34D399")]
    for i, (f, c) in enumerate(files):
        y = 134 + i * 38
        if i == 2:
            b.append(rr(68, y - 18, 154, 30, 8, "#1E3A5F"))
        b.append(f'<circle cx="88" cy="{y - 3}" r="4" fill="{c}"/>')
        b.append(txt(102, y + 1, f, 11, "#E2E8F0" if i == 2 else "#94A3B8", 700, MONO))
    b.append(txt(262, 82, "app.js", 11, "#7DD3FC", 800, MONO))
    b.append('<circle cx="700" cy="78" r="6" fill="#10B981"/><circle cx="680" cy="78" r="6" fill="#F59E0B"/><circle cx="660" cy="78" r="6" fill="#EF4444"/>')
    code = [("1", "const kelas = await kodekita.buka({", "#7DD3FC"), ("2", "  mataKuliah: 'RPL',", "#FDE047"), ("3", "  anggota: ['Nadia', 'Kevin'],", "#FDE047"), ("4", "});", "#7DD3FC"), ("5", "", "#64748B"), ("6", "kelas.on('saran', (ide) => {", "#7DD3FC"), ("7", "  tampilkan(ide);", "#E2E8F0"), ("8", "});", "#7DD3FC")]
    for i, (n, line, c) in enumerate(code):
        y = 126 + i * 32
        b.append(txt(258, y, n, 10, "#475569", 700, MONO))
        b.append(txt(288, y, line, 12, c, 600, MONO))
    b.append(rr(250, 396, 470, 40, 10, "#0B1220", "#1E3A5F"))
    b.append(txt(268, 421, "> 3 anggota aktif · tersimpan otomatis", 11, "#34D399", 700, MONO))
    write("kodekita", "\n".join(b))


def generic_detail(name, base_body, title, subtitle, col1, col2, accent):
    """Lightweight secondary screens reused for gallery variety."""
    b = list(base_body)
    b.append(rr(52, 40, 696, 420, 20, "#FFFFFF", "#E2E8F0"))
    b.append(txt(84, 86, title, 21, "#0F172A", 800))
    b.append(txt(84, 108, subtitle, 11, "#64748B", 600))
    b.append(rr(84, 134, 304, 138, 14, col1, opacity="0.16"))
    b.append(rr(408, 134, 308, 138, 14, col2, opacity="0.16"))
    b.append(txt(104, 168, "RINGKASAN", 9, "#475569", 800, MONO, spacing="1"))
    b.append(txt(104, 214, "82%", 32, "#0F172A", 800))
    b.append(txt(104, 244, "progres fitur utama", 10, "#64748B", 600))
    b.append(txt(428, 168, "STATUS", 9, "#475569", 800, MONO, spacing="1"))
    for i, w in enumerate([210, 150, 184, 112]):
        b.append(rr(428, 188 + i * 18, w, 8, 4, accent if i == 0 else "#CBD5E1"))
    for i in range(4):
        b.append(rr(84, 296 + i * 30, 632, 24, 7, "#F8FAFC", "#E2E8F0"))
        b.append(rr(98, 303 + i * 30, 110 + i * 34, 10, 5, "#CBD5E1"))
        b.append(rr(480, 303 + i * 30, 120, 10, 5, accent, opacity="0.5"))
        b.append(rr(628, 303 + i * 30, 72, 10, 5, "#CBD5E1"))
    write(name, "\n".join(b))


# Build primary + secondary screens.
campusloop(); campusloop_2(); campusloop_3()
selarasa(); selarasa_2(); selarasa_3()
lumen(); lumen_2(); lumen_3()
ruangakses(); ruangakses_2(); ruangakses_3()
shortcut(); shortcut_2(); shortcut_3()
trashtalk(); trashtalk_2(); trashtalk_3()
labslot(); studiomap(); ecopulse(); kodekita()

generic_detail("labslot-2", ['<rect width="800" height="500" fill="#E8F1FA"/>'], "Riwayat Peminjaman", "Semua reservasi lab yang tercatat di sistem", "#0F4C81", "#38BDF8", "#0EA5E9")
generic_detail("labslot-3", ['<rect width="800" height="500" fill="#E8F1FA"/>'], "Persetujuan Dosen", "Antrean pengajuan slot lab praktikum", "#F59E0B", "#0F4C81", "#F59E0B")
generic_detail("studiomap-2", ['<rect width="800" height="500" fill="#0B2545"/>'], "Ketersediaan Studio", "Ringkasan jadwal studio musik kampus", "#0EA5E9", "#F59E0B", "#0EA5E9")
generic_detail("studiomap-3", ['<rect width="800" height="500" fill="#0B2545"/>'], "Detail Ruang Studio C", "Fasilitas, kapasitas, dan aturan pemakaian", "#F59E0B", "#0EA5E9", "#F59E0B")
generic_detail("ecopulse-2", ['<rect width="800" height="500" fill="#F0FDF4"/>'], "Riwayat Konsumsi", "Tren pemakaian listrik 30 hari terakhir", "#16A34A", "#0EA5E9", "#16A34A")
generic_detail("ecopulse-3", ['<rect width="800" height="500" fill="#F0FDF4"/>'], "Peringatan Anomali", "Notifikasi lonjakan daya dari sensor IoT", "#F59E0B", "#16A34A", "#F59E0B")
generic_detail("kodekita-2", ['<rect width="800" height="500" fill="#0B1220"/>'], "Riwayat Versi", "Perubahan kode dan kontribusi anggota tim", "#0EA5E9", "#F59E0B", "#38BDF8")
generic_detail("kodekita-3", ['<rect width="800" height="500" fill="#0B1220"/>'], "Forum Diskusi", "Tanya jawab dan catatan review antaranggota", "#34D399", "#0EA5E9", "#34D399")

print(f"Generated {len(list(OUT.glob('*.svg')))} SVG files in {OUT}")
