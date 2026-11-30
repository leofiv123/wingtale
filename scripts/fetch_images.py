"""Find a freely licensed photo of the aircraft (or its type with the airline) for named cases.
Writes scripts/images.json and downloads resized copies into public/img/."""
import json, os, re, sys, time, urllib.parse, urllib.request, ssl, io
from PIL import Image

CA = os.path.expanduser('~/.ccr/ca-bundle.crt')
CTX = ssl.create_default_context(cafile=CA)
UA = 'WingtaleImageBot/1.0 (https://github.com/leofiv123/wingtale; leofiv123@users.noreply.github.com)'
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'public', 'img')
os.makedirs(OUT, exist_ok=True)
DB = os.path.join(HERE, 'images.json')
done = json.load(open(DB)) if os.path.exists(DB) else {}

def get(url, tries=6):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            return urllib.request.urlopen(req, context=CTX, timeout=40).read()
        except Exception as e:
            if i == tries - 1: raise
            time.sleep(30 if '429' in str(e) else 3 * (i + 1))

def api(site, **p):
    p.update(format='json', formatversion='2', maxlag='5')
    time.sleep(1.2)
    r = json.loads(get(f'https://{site}/w/api.php?' + urllib.parse.urlencode(p)))
    r.setdefault('query', {})
    return r

BAD = re.compile(r'wreck|crash|debris|memorial|site|fire|burn|remain|victim|funeral|recover|search|map|route|diagram|seat|chart|path|radar|logo|flag|coat.of.arms|locator|cockpit.voice|cvr|fdr|recorder|grave|cemetery|monument|plaque|ceremony|rescue|salvage|fuselage.section|engine.part|tail.section|location|track|altitude|graph|plot|aftermath|damage|scene', re.I)
LIC_OK = re.compile(r'^(public domain|pd|cc0|cc by(-sa)? [\d.]+|cc by(-sa)?$|cc-by(-sa)?-[\d.]+)', re.I)

def norm(s): return re.sub(r'[^A-Z0-9]', '', (s or '').upper())

def info(titles):
    out = {}
    for i in range(0, len(titles), 40):
        r = api('commons.wikimedia.org', action='query', prop='imageinfo', iiprop='url|size|extmetadata|mime', iiurlwidth='960', titles='|'.join(titles[i:i + 40]))
        for pg in r['query'].get('pages', []):
            ii = (pg.get('imageinfo') or [None])[0]
            if ii: out[pg['title']] = ii
    return out

def strip(html): return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', html or '')).strip()

targets = json.load(open(sys.argv[1]))
n_new = 0
for cid, (wiki, reg, ac, fname) in targets.items():
    if cid in done: continue
    regs = [r.strip() for r in re.split(r'[,/;]| and ', reg or '') if len(norm(r)) >= 4]
    cands = []  # (title, base score)
    try:
        for rg in regs[:2]:
            r = api('commons.wikimedia.org', action='query', list='search', srnamespace='6', srsearch=f'"{rg}"', srlimit='12')
            cands += [(x['title'], 3) for x in r['query'].get('search', [])]
            time.sleep(0.4)
        r = api('en.wikipedia.org', action='query', prop='images', titles=wiki, imlimit='60', redirects='1')
        for pg in r['query'].get('pages', []):
            cands += [(x['title'], 1) for x in pg.get('images', [])]
        time.sleep(0.4)
    except Exception as e:
        print('ERR search', cid, e); continue
    seen = {}
    for t, s in cands:
        if not re.search(r'\.(jpe?g)$', t, re.I): continue
        seen[t] = max(seen.get(t, 0), s)
    if not seen: done[cid] = None; continue
    try:
        meta = info(list(seen))
    except Exception as e:
        print('ERR info', cid, e); continue
    best = None
    for t, base in seen.items():
        ii = meta.get(t)
        if not ii or ii.get('width', 0) < 640 or ii.get('width', 0) < ii.get('height', 1): continue
        em = ii.get('extmetadata', {})
        lic = strip(em.get('LicenseShortName', {}).get('value'))
        if not LIC_OK.match(lic): continue
        desc = strip(em.get('ImageDescription', {}).get('value'))
        cats = strip(em.get('Categories', {}).get('value'))
        text = t + ' ' + desc[:400]
        if BAD.search(text): continue
        score = base
        if any(norm(rg) and norm(rg) in norm(text + ' ' + cats) for rg in regs): score += 4
        if ac and ac.split()[0].lower() in text.lower(): score += 1
        if best is None or score > best[0]: best = (score, t, ii, lic, em)
    if not best or best[0] < 2:
        done[cid] = None; json.dump(done, open(DB, 'w'), ensure_ascii=False, indent=0); continue
    score, t, ii, lic, em = best
    try:
        raw = get(ii['thumburl'])
        im = Image.open(io.BytesIO(raw)).convert('RGB')
        w = 800; h = round(im.height * w / im.width)
        im = im.resize((w, h), Image.LANCZOS)
        im.save(os.path.join(OUT, cid + '.jpg'), 'JPEG', quality=72, optimize=True, progressive=True)
        th = im.resize((160, round(h * 160 / w)), Image.LANCZOS)
        th.save(os.path.join(OUT, cid + '_t.jpg'), 'JPEG', quality=70, optimize=True)
    except Exception as e:
        print('ERR dl', cid, e); continue
    artist = strip(em.get('Artist', {}).get('value'))[:120] or 'Unknown author'
    done[cid] = dict(file=t, page=ii.get('descriptionurl'), artist=artist, license=lic,
                     license_url=em.get('LicenseUrl', {}).get('value'), w=w, h=h, exact=score >= 5)
    n_new += 1
    print(cid, score, t[:70], lic)
    json.dump(done, open(DB, 'w'), ensure_ascii=False, indent=0)
    time.sleep(0.5)
json.dump(done, open(DB, 'w'), ensure_ascii=False, indent=0)
print('new', n_new, 'with image', sum(1 for v in done.values() if v))
