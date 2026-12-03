"""Marketing versions of the store screenshots: headline on top, app screen below.
python3 scripts/store_frames.py   -> store/framed/{iphone,ipad,play}/N.png"""
import os, glob
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = R + '/node_modules/@fontsource/'
SETS = {'iphone': ('store/shots', 1320, 2868), 'ipad': ('store/shots_ipad', 2064, 2752), 'play': ('store/shots_play', 1242, 2208)}
COPY = [
 ('1_map', 'Air accidents<br>on a world map', '11,205 cases since 1990'),
 ('2_map_case', 'Tap a dot to<br>open the case', 'Airliners, small planes and helicopters'),
 ('3_case', 'What happened<br>and why', 'Taken from the official report'),
 ('4_stories', '289 long stories', 'For the cases you want to read in full'),
 ('5_stats', 'Accidents<br>in numbers', 'By cause, flight phase and aircraft type'),
 ('6_causes', 'The eight<br>main causes', 'Open one and see every case'),
 ('7_full_story', 'One story free<br>every day', 'Three more cases a day cost nothing'),
]
def page(src, w, h, n, head, sub, wide):
    from PIL import Image
    r, g, bl = Image.open(src).convert('RGB').getpixel((6, 6))
    bar = f'rgb({r},{g},{bl})'; fg = '#111' if r + g + bl > 380 else '#fff'
    u = w / 100
    sw = 58 if wide else 76
    m = (100 - sw) / 2
    bz = u * (1.5 if wide else 2.2)            # bezel
    rad = u * (3.4 if wide else 8.5)
    sb = u * (2.6 if wide else 6.2)            # status bar height
    top = u * (30 if wide else 47)
    icons = f'''<svg viewBox="0 0 66 16" height="{sb*.36:.0f}" fill="{fg}"><rect x="0" y="9" width="3" height="6" rx="1"/><rect x="5" y="6" width="3" height="9" rx="1"/><rect x="10" y="3" width="3" height="12" rx="1"/><rect x="15" y="0" width="3" height="15" rx="1"/><path d="M24 6a10 10 0 0 1 14 0l-1.6 1.7a7.6 7.6 0 0 0-10.8 0zM27 9.2a5.6 5.6 0 0 1 8 0l-4 4.3z"/><rect x="44" y="1.5" width="19" height="12" rx="3.5" fill="none" stroke="{fg}" stroke-width="1.3" opacity=".5"/><rect x="46" y="3.5" width="13" height="8" rx="2"/></svg>'''
    cam = f'<i style="position:absolute;left:50%;top:{sb*.5:.0f}px;width:{u*(1.0 if wide else 15):.0f}px;height:{u*(1.0 if wide else 4.1):.0f}px;border-radius:99px;background:#0b0b0c;transform:translate(-50%,-50%)"></i>'
    btn = '' if wide else f'<i class="b" style="right:-{bz*.32:.0f}px;top:{u*26:.0f}px;height:{u*13:.0f}px"></i><i class="b" style="left:-{bz*.32:.0f}px;top:{u*20:.0f}px;height:{u*7:.0f}px"></i><i class="b" style="left:-{bz*.32:.0f}px;top:{u*30:.0f}px;height:{u*7:.0f}px"></i>'
    return f'''<html><head><style>
@font-face{{font-family:IT;font-weight:700;src:url(file://{F}inter-tight/files/inter-tight-latin-700-normal.woff2)}}
@font-face{{font-family:IN;font-weight:400;src:url(file://{F}inter/files/inter-latin-400-normal.woff2)}}
@font-face{{font-family:IN;font-weight:600;src:url(file://{F}inter/files/inter-latin-600-normal.woff2)}}
@font-face{{font-family:JM;font-weight:500;src:url(file://{F}jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2)}}
*{{margin:0;box-sizing:border-box}} body{{width:{w}px;height:{h}px;background:#F4F2EE;overflow:hidden;position:relative}}
.t{{position:absolute;left:{m}%;right:{m}%;top:{u*(6 if wide else 10.5):.0f}px}}
.k{{display:flex;align-items:center;gap:{u*(1.5 if wide else 2.6):.0f}px;font:500 {u*(1.5 if wide else 2.5):.0f}px/1 JM;letter-spacing:.1em;text-transform:uppercase;color:#5F5F5F;padding-bottom:{u*(1.4 if wide else 2.4):.0f}px;border-bottom:{max(2, u*.18):.0f}px solid #111;margin-bottom:{u*(2 if wide else 3.4):.0f}px}}
.k b{{width:{u*(1.3 if wide else 2.2):.0f}px;height:{u*(1.3 if wide else 2.2):.0f}px;border-radius:50%;background:#FF4F00;box-shadow:0 0 0 {u*(.35 if wide else .6):.1f}px #F4F2EE,0 0 0 {u*(.55 if wide else .9):.1f}px #FF4F00}}
.k span{{margin-left:auto}}
h1{{font:700 {u*(6 if wide else 8.6):.0f}px/1.06 IT;letter-spacing:-.015em;color:#111}}
p{{font:400 {u*(2.3 if wide else 3.5):.0f}px/1.3 IN;color:#5F5F5F;margin-top:{u*(1.3 if wide else 2):.0f}px}}
.ph{{position:absolute;left:{m}%;width:{sw}%;top:{top:.0f}px;background:#111;border-radius:{rad:.0f}px;padding:{bz:.0f}px;box-shadow:0 {u*1.5:.0f}px {u*5:.0f}px rgba(17,17,17,.18)}}
.sc{{border-radius:{rad-bz:.0f}px;overflow:hidden;position:relative;background:{bar}}}
.sb{{height:{sb:.0f}px;display:flex;align-items:center;justify-content:space-between;padding:0 {u*(1.6 if wide else 6):.0f}px;font:600 {sb*.36:.0f}px/1 IN;color:{fg}}}
.sc img{{display:block;width:100%}}
.b{{position:absolute;width:{bz*.5:.0f}px;background:#111;border-radius:{bz:.0f}px}}
</style></head><body><div class="t"><div class="k"><b></b>Wingtale<span>{n} / 7</span></div><h1>{head}</h1><p>{sub}</p></div>
<div class="ph">{btn}<div class="sc"><div class="sb"><span>9:41</span>{icons}</div>{cam}<img src="file://{src}"></div></div></body></html>'''
with sync_playwright() as p:
    br = p.chromium.launch()
    for name, (d, w, h) in SETS.items():
        out = f'{R}/store/framed/{name}'; os.makedirs(out, exist_ok=True)
        pg = br.new_page(viewport={'width': w, 'height': h})
        for i, (f, head, sub) in enumerate(COPY, 1):
            open('/tmp/_frame.html','w').write(page(f'{R}/{d}/{f}.png', w, h, i, head, sub, name == 'ipad')); pg.goto('file:///tmp/_frame.html'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(350)
            pg.screenshot(path=f'{out}/{i}.png')
        pg.close()
    br.close()
