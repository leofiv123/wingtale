# Store screenshots from the running preview (npx vite preview --port 4301). Usage: python3 scripts/store_shots.py iphone|ipad|play
import sys
from playwright.sync_api import sync_playwright
SETS = {'iphone': ((440, 956), 3, 'store/shots'), 'ipad': ((1032, 1376), 2, 'store/shots_ipad'), 'play': ((414, 736), 3, 'store/shots_play')}
vp, scale, out = SETS[sys.argv[1]]
BASE = 'http://localhost:4301/'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
    ctx = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, device_scale_factor=scale, reduced_motion='reduce')
    pg = ctx.new_page(); pg.goto(BASE)
    pg.evaluate("()=>{localStorage.clear();localStorage.setItem('wt-seen','1');localStorage.setItem('wt-onb','true');localStorage.setItem('wt-theme','\"light\"')}")
    pg.reload(); pg.wait_for_timeout(6500)
    go = lambda h, w=1500: (pg.evaluate("h=>{location.hash=h}", h), pg.wait_for_timeout(w))
    shot = lambda n: pg.screenshot(path=f'{out}/{n}.png')
    shot('1_map')
    # a well known case on the map
    pg.fill('#mq', 'Spanair 5022'); pg.wait_for_timeout(900); pg.click('#mres button'); pg.wait_for_timeout(3500); shot('2_map_case')
    go('case/fr-cc93d9f1bdd6', 2500); shot('3_case')
    go('stories', 2000); shot('4_stories')
    go('stats', 1500); shot('5_stats')
    go('stats/causes', 1500); shot('6_causes')
    go('case/fr-cc93d9f1bdd6', 2500)
    pg.click('#longbtn'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{const v=document.getElementById('caseview');const t=[...v.querySelectorAll('.lsec')].find(e=>/Timeline/.test(e.textContent))||v.querySelector('#longbox');v.scrollTop=(v.querySelector('#longbox')).offsetTop-90}"); pg.wait_for_timeout(600); shot('7_full_story')
    b.close()
print('ok', sys.argv[1])
