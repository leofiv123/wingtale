"""Marketing versions of the store screenshots: headline on top, app screen below.
python3 scripts/store_frames.py   -> store/framed/{iphone,ipad,play}/N.png"""
import os, glob
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = R + '/node_modules/@fontsource/'
SETS = {'iphone': ('store/shots', 1320, 2868), 'ipad': ('store/shots_ipad', 2064, 2752), 'play': ('store/shots_play', 1242, 2208)}
COPY = [
 ('1_map', 'Map', 'The world map<br>of <b>air accidents</b>', '11,205 cases from 1990 until today', 0),
 ('2_map_case', 'Cases', '<b>Tap a dot</b> and read<br>what happened', 'Airliners, small planes, helicopters', 1),
 ('3_case', 'Reports', 'The official cause<br>in <b>plain words</b>', 'With the original report one tap away', 0),
 ('4_stories', 'Stories', '<b>289 stories</b> you<br>will not put down', 'Researched from the investigation files', 2),
 ('5_stats', 'Stats', 'See what brings<br><b>planes down</b>', 'Causes, flight phases and aircraft types', 0),
 ('6_causes', 'Causes', '<b>Eight causes</b><br>behind the numbers', 'Open any of them and see every case', 1),
 ('7_full_story', 'Daily', 'A <b>new story</b><br>every morning', 'Read the story of the day for free', 0),
]
# background, ink, muted, accent  (the app's own colours)
BG = [('#FFFFFF', '#111111', '#5F5F5F', '#FF4F00'), ('#0E1116', '#F2F3F5', '#9AA3B2', '#FF4F00'), ('#FF4F00', '#111111', '#3A1400', '#FFFFFF')]
def page(src, w, h, n, kick, head, sub, v, wide):
    bg, ink, mute, acc = BG[v]
    u = w / 100
    sw = 62 if wide else 80
    line = '#111111' if v != 1 else '#2A2F3A'
    return f'''<html><head><style>
@font-face{{font-family:IT;font-weight:800;src:url(file://{F}inter-tight/files/inter-tight-latin-800-normal.woff2)}}
@font-face{{font-family:IN;font-weight:500;src:url(file://{F}inter/files/inter-latin-500-normal.woff2)}}
@font-face{{font-family:JM;font-weight:500;src:url(file://{F}jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2)}}
*{{margin:0;box-sizing:border-box}} body{{width:{w}px;height:{h}px;background:{bg};overflow:hidden;position:relative}}
.k{{font:500 {u*(1.7 if wide else 2.6):.0f}px/1 JM;letter-spacing:.12em;text-transform:uppercase;color:{acc if v != 2 else ink};text-align:center;padding-top:{u*(4.2 if wide else 6.6):.0f}px}}
h1{{font:800 {u*(7.2 if wide else 9.4):.0f}px/1.03 IT;letter-spacing:-.022em;word-spacing:.04em;color:{ink};text-align:center;margin-top:{u*(1.5 if wide else 2.4):.0f}px}}
h1 b{{color:{acc};font-weight:800}}
p{{font:500 {u*(2.4 if wide else 3.4):.0f}px/1.3 IN;color:{mute};text-align:center;margin-top:{u*(1.5 if wide else 2.3):.0f}px}}
.s{{position:absolute;left:{(100-sw)/2}%;width:{sw}%;top:{u*(27 if wide else 41):.0f}px;border-radius:{u*(3 if wide else 6):.0f}px;overflow:hidden;border:{u*(.8 if wide else 1.1):.0f}px solid {line};box-shadow:0 {u*2:.0f}px {u*6:.0f}px rgba(0,0,0,{.16 if v == 0 else .3})}}
.s img{{display:block;width:100%}}</style></head><body><div class="k">{n:02d} {kick}</div><h1>{head}</h1><p>{sub}</p><div class="s"><img src="file://{src}"></div></body></html>'''
with sync_playwright() as p:
    br = p.chromium.launch()
    for name, (d, w, h) in SETS.items():
        out = f'{R}/store/framed/{name}'; os.makedirs(out, exist_ok=True)
        pg = br.new_page(viewport={'width': w, 'height': h})
        for i, (f, kick, head, sub, v) in enumerate(COPY, 1):
            open('/tmp/_frame.html','w').write(page(f'{R}/{d}/{f}.png', w, h, i, kick, head, sub, v, name == 'ipad')); pg.goto('file:///tmp/_frame.html'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(350)
            pg.screenshot(path=f'{out}/{i}.png')
        pg.close()
    br.close()
