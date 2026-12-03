"""Marketing versions of the store screenshots: headline on top, app screen below.
python3 scripts/store_frames.py   -> store/framed/{iphone,ipad,play}/N.png"""
import os, glob
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = R + '/node_modules/@fontsource/'
SETS = {'iphone': ('store/shots', 1320, 2868), 'ipad': ('store/shots_ipad', 2064, 2752), 'play': ('store/shots_play', 1242, 2208)}
COPY = [
 ('1_map', 'Every accident<br>on one map', '11,205 cases from 1990 until today', 0),
 ('2_map_case', 'Tap a dot and read<br>what happened', 'Airliners, small planes, helicopters', 1),
 ('3_case', 'The official cause<br>in plain words', 'With the original report one tap away', 0),
 ('4_stories', '289 stories you<br>will not put down', 'Researched from the investigation files', 2),
 ('5_stats', 'See what brings<br>planes down', 'Causes, flight phases and aircraft types', 0),
 ('6_causes', 'Eight causes<br>behind the numbers', 'Open any of them and see every case', 1),
 ('7_full_story', 'A new story<br>every morning', 'Read the story of the day for free', 2),
]
BG = [('#F6EFE4', '#111111', '#6B6459'), ('#111111', '#F6EFE4', '#A9A296'), ('#FF4F00', '#111111', '#3A1400')]
def page(src, w, h, head, sub, v, wide):
    bg, ink, mute = BG[v]
    u = w / 100
    sw = 62 if wide else 80
    return f'''<html><head><style>
@font-face{{font-family:SS;font-weight:700;src:url(file://{F}source-serif-4/files/source-serif-4-latin-700-normal.woff2)}}
@font-face{{font-family:IN;font-weight:500;src:url(file://{F}inter/files/inter-latin-500-normal.woff2)}}
*{{margin:0;box-sizing:border-box}} body{{width:{w}px;height:{h}px;background:{bg};overflow:hidden;position:relative}}
h1{{font:700 {u*(7.4 if wide else 9.6):.0f}px/1.04 SS;letter-spacing:-.02em;color:{ink};text-align:center;padding-top:{u*(5.5 if wide else 9):.0f}px}}
p{{font:500 {u*(2.5 if wide else 3.5):.0f}px/1.3 IN;color:{mute};text-align:center;margin-top:{u*(1.6 if wide else 2.4):.0f}px}}
.s{{position:absolute;left:{(100-sw)/2}%;width:{sw}%;top:{u*(27 if wide else 40):.0f}px;border-radius:{u*(3 if wide else 6):.0f}px;overflow:hidden;border:{u*(.9 if wide else 1.2):.0f}px solid #111;box-shadow:0 {u*2:.0f}px {u*6:.0f}px rgba(0,0,0,.28)}}
.s img{{display:block;width:100%}}</style></head><body><h1>{head}</h1><p>{sub}</p><div class="s"><img src="file://{src}"></div></body></html>'''

def hero(w, h, dev, wide):
    u = w / 100
    a, b = f'{R}/store/hero/{dev}_dark_globe.png', f'{R}/store/hero/{dev}_light_map.png'
    sw = 46 if wide else 58
    rad, bor = (2.4, .7) if wide else (5, 1.1)
    top = 33 if wide else 52
    return f'''<html><head><style>
@font-face{{font-family:SS;font-weight:700;src:url(file://{F}source-serif-4/files/source-serif-4-latin-700-normal.woff2)}}
@font-face{{font-family:IN;font-weight:500;src:url(file://{F}inter/files/inter-latin-500-normal.woff2)}}
@font-face{{font-family:IN;font-weight:600;src:url(file://{F}inter/files/inter-latin-600-normal.woff2)}}
*{{margin:0;box-sizing:border-box}} body{{width:{w}px;height:{h}px;background:#0E1116;overflow:hidden;position:relative}}
.k{{font:600 {u*(1.9 if wide else 2.9):.0f}px/1 IN;letter-spacing:.14em;text-transform:uppercase;color:#FF4F00;text-align:center;padding-top:{u*(4.5 if wide else 7.5):.0f}px}}
h1{{font:700 {u*(7.6 if wide else 10.6):.0f}px/1.02 SS;letter-spacing:-.02em;color:#F6EFE4;text-align:center;margin-top:{u*(1.6 if wide else 2.6):.0f}px}}
h1 b{{color:#FF4F00;font-weight:700}}
p{{font:500 {u*(2.5 if wide else 3.6):.0f}px/1.35 IN;color:#A9A296;text-align:center;margin-top:{u*(1.8 if wide else 2.8):.0f}px}}
.d{{position:absolute;width:{sw}%;top:{u*top:.0f}px;border-radius:{u*rad:.0f}px;overflow:hidden;border:{u*bor:.0f}px solid #2A2F3A;box-shadow:0 {u*2:.0f}px {u*7:.0f}px rgba(0,0,0,.6)}}
.d img{{display:block;width:100%}}
.l{{left:{2 if wide else -5}%;transform:rotate(-5deg);transform-origin:50% 20%}}
.r{{right:{2 if wide else -5}%;top:{u*(top+8):.0f}px;transform:rotate(5deg);transform-origin:50% 20%;border-color:#111}}
</style></head><body><div class="k">11,205 cases since 1990</div><h1>The world map<br>of <b>air accidents</b></h1><p>Tap any dot and read what happened,<br>why it happened and what was learned</p>
<div class="d l"><img src="file://{a}"></div><div class="d r"><img src="file://{b}"></div></body></html>'''
with sync_playwright() as p:
    br = p.chromium.launch()
    for name, (d, w, h) in SETS.items():
        out = f'{R}/store/framed/{name}'; os.makedirs(out, exist_ok=True)
        pg = br.new_page(viewport={'width': w, 'height': h})
        for i, (f, head, sub, v) in enumerate(COPY, 1):
            open('/tmp/_frame.html','w').write(page(f'{R}/{d}/{f}.png', w, h, head, sub, v, name == 'ipad')); pg.goto('file:///tmp/_frame.html'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(350)
            if i == 1: open('/tmp/_frame.html','w').write(hero(w, h, 'ipad' if name == 'ipad' else 'iphone', name == 'ipad')); pg.goto('file:///tmp/_frame.html'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(500)
            pg.screenshot(path=f'{out}/{i}.png')
        pg.close()
    br.close()
