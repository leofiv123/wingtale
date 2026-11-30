"""Builds the static case data for the app from the checked pipeline outputs.
index.json: one compact row per case for map, list and search.
c/NN.json: full detail, split into 64 chunks by id hash."""
import json, os, hashlib, re

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'data')
os.makedirs(os.path.join(OUT, 'c'), exist_ok=True)

CC = {'US': 'USA', 'CH': 'Switzerland', 'DE': 'Germany', 'AT': 'Austria', 'GB': 'United Kingdom', 'FR': 'France', 'IT': 'Italy',
      'LI': 'Liechtenstein', 'ES': 'Spain', 'NL': 'Netherlands', 'BE': 'Belgium', 'PL': 'Poland', 'CZ': 'Czechia', 'HR': 'Croatia',
      'SI': 'Slovenia', 'DK': 'Denmark', 'NO': 'Norway', 'SE': 'Sweden', 'IE': 'Ireland', 'PT': 'Portugal', 'GR': 'Greece', 'HU': 'Hungary',
      'TC': 'Turks and Caicos', 'IM': 'Isle of Man', 'GG': 'Guernsey', 'JE': 'Jersey', 'AE': 'United Arab Emirates', 'TH': 'Thailand',
      'ET': 'Ethiopia', 'MH': 'Marshall Islands', 'CA': 'Canada', 'MX': 'Mexico', 'BS': 'Bahamas', 'PR': 'Puerto Rico', 'SK': 'Slovakia',
      'LU': 'Luxembourg', 'MC': 'Monaco', 'MT': 'Malta', 'CY': 'Cyprus', 'IS': 'Iceland', 'FI': 'Finland', 'RO': 'Romania', 'BG': 'Bulgaria',
      'RS': 'Serbia', 'BA': 'Bosnia and Herzegovina', 'ME': 'Montenegro', 'AL': 'Albania', 'MK': 'North Macedonia', 'TR': 'Turkey',
      'MA': 'Morocco', 'TN': 'Tunisia', 'DZ': 'Algeria', 'EG': 'Egypt', 'KE': 'Kenya', 'ZA': 'South Africa', 'IN': 'India', 'CN': 'China',
      'JP': 'Japan', 'AU': 'Australia', 'NZ': 'New Zealand', 'BR': 'Brazil', 'AR': 'Argentina', 'CL': 'Chile', 'NP': 'Nepal', 'GL': 'Greenland',
      'FO': 'Faroe Islands', 'GI': 'Gibraltar', 'RE': 'Réunion', 'GP': 'Guadeloupe', 'MQ': 'Martinique', 'GF': 'French Guiana', 'PF': 'French Polynesia',
      'NC': 'New Caledonia', 'YT': 'Mayotte', 'PM': 'Saint Pierre and Miquelon', 'BL': 'Saint Barthélemy', 'MF': 'Saint Martin', 'SN': 'Senegal',
      'ML': 'Mali', 'CI': "Côte d'Ivoire", 'MG': 'Madagascar', 'MU': 'Mauritius', 'DO': 'Dominican Republic', 'VG': 'British Virgin Islands',
      'KY': 'Cayman Islands', 'BM': 'Bermuda', 'AG': 'Antigua and Barbuda', 'LC': 'Saint Lucia', 'GD': 'Grenada', 'BB': 'Barbados', 'TT': 'Trinidad and Tobago'}
# rough boxes [lat_min, lat_max, lng_min, lng_max] to catch broken coordinates
BOX = {'CH': (45.7, 47.9, 5.8, 10.6), 'DE': (47.2, 55.1, 5.8, 15.1), 'AT': (46.3, 49.1, 9.4, 17.2), 'FR': (41.2, 51.2, -5.3, 9.7),
       'GB': (49.8, 61.0, -8.7, 2.0), 'AU': (-44.0, -9.0, 112.0, 154.5), 'US': (17.0, 72.0, -180.0, -64.0)}
def fixpos(c):
    lat, lng, cc = c.get('lat'), c.get('lng'), c.get('cc')
    if lat is None or lng is None: return
    if abs(lat) > 90 or abs(lng) > 180:
        c['lat'] = c['lng'] = None; return
    b = BOX.get(cc)
    if not b: return
    inside = lambda a, o: b[0] <= a <= b[1] and b[2] <= o <= b[3]
    if inside(lat, lng): return
    if inside(lat, -lng): c['lng'] = -lng; return
    c['lat'] = c['lng'] = None
LOCAL = r'\b(Deutschland|Schweiz|Österreich|Suisse|Svizzera|Allemagne|Autriche|France)\b'
def clean_place(p, cc):
    if not p: return p
    p = re.sub(r',\s*,', ',', p).strip(' ,')
    p = re.sub(r'\bMc([a-z])', lambda m: 'Mc' + m.group(1).upper(), p)
    p = re.sub(r'\b(nahe|bei|in der Nähe von|près de|à proximité de|vicino a)\b', 'near', p)
    p = re.sub(r',?\s*' + LOCAL + r'\s*$', '', p).strip(' ,/')
    return p
AUTH = {'US': ('NTSB', 'National Transportation Safety Board, USA'), 'CH': ('SUST', 'Swiss Transportation Safety Investigation Board'),
        'DE': ('BFU', 'German Federal Bureau of Aircraft Accident Investigation'), 'AT': ('SUB', 'Austrian Safety Investigation Authority'),
        'NR': ('No report', 'No public final report available'), 'UK': ('AAIB', 'UK Air Accidents Investigation Branch'), 'FR': ('BEA', 'French Bureau of Enquiry and Analysis for Civil Aviation Safety'), 'AU': ('ATSB', 'Australian Transport Safety Bureau')}

def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None

def intn(v):
    try:
        return int(float(v))
    except (TypeError, ValueError):
        return None

GEO = json.load(open(os.path.join(os.path.dirname(__file__), 'geo_est.json'))) if os.path.exists(os.path.join(os.path.dirname(__file__), 'geo_est.json')) else {}
cases = []

# USA
for c in json.load(open('/home/claude/tierA/full/final.json')):
    lat, lng = num(c.get('lat')), num(c.get('lng'))
    cases.append(dict(id='us-' + c['ntsb_no'], src='US', date=c.get('date'), place=c.get('place'), cc='US',
        lat=lat, lng=lng, exact=lat is not None, aircraft=c.get('aircraft'), reg=c.get('registration'), cat=c.get('category'),
        injury=c.get('injury'), fat=intn(c.get('fatalities')), weather=c.get('weather'), age=intn(c.get('pilot_age')),
        headline=c.get('headline'), summary=c.get('summary'), lesson=c.get('lesson'), pc=c.get('probable_cause'), pc_note=None,
        phase=c.get('phase'), cause=c.get('cause'), theme=c.get('primary_theme'), url=c.get('source_url'), op=None, onboard=None, hours=None))

# USA commercial (Part 121, 125, 129, 135)
for c in json.load(open('/home/claude/uscom/final.json')):
    if not c.get('headline'): continue
    cc = 'US' if c.get('ev_country') in ('USA', None, '') else c['ev_country']
    cases.append(dict(id='us-' + c['ntsb_no'], src='US', date=c.get('date'), place=c.get('place'), cc=cc,
        lat=c.get('lat'), lng=c.get('lng'), exact=c.get('lat') is not None, aircraft=c.get('aircraft'), reg=c.get('registration'), cat=c.get('category'),
        injury=c.get('injury'), fat=c.get('fatalities'), weather=c.get('weather'), age=None,
        headline=c.get('headline'), summary=c.get('summary'), lesson=c.get('lesson'), pc=c.get('probable_cause'), pc_note=None,
        phase=c.get('phase'), cause=c.get('cause'), theme=c.get('primary_theme'), url=c.get('source_url'), op={'121': 'airline', '129': 'airline', '125': 'commercial', '135': 'commercial'}[c['far_part']],
        onboard=None, hours=None, operator=c.get('operator') or None))

SUST_URLS = json.load(open('/home/claude/dach/sust_urls.json'))
# DACH
for c in json.load(open('/home/claude/dach/final.json')):
    if not c.get('is_report'):
        continue
    oc = c.get('old_country'); ac_ = c.get('accident_country')
    src = 'CH' if oc == 'CH' else (ac_ if ac_ in ('DE', 'AT') else 'DE')
    lang = {'de': 'German', 'fr': 'French', 'it': 'Italian', 'en': 'English'}.get(c.get('language'), None)
    cases.append(dict(id='dach-' + c['id'][:12], src=src, date=c.get('date'), place=c.get('place'), cc=c.get('accident_country') or src,
        lat=c.get('lat'), lng=c.get('lng'), exact=c.get('coord_source') == 'report', aircraft=c.get('aircraft'),
        reg=', '.join(c.get('registrations') or []) or None, cat=c.get('category'), injury=c.get('injury'), fat=c.get('fatalities'),
        weather=c.get('weather'), age=c.get('pilot_age'), headline=c.get('headline'), summary=c.get('summary'), lesson=c.get('lesson'),
        pc=c.get('probable_cause_en'), pc_note=('Translated from the %s report' % lang) if lang and lang != 'English' else None,
        phase=c.get('phase'), cause=c.get('cause'), theme=c.get('primary_theme'), url=SUST_URLS.get(c['id']) or ('https://www.bfu-web.de/SiteGlobals/Forms/Suche/Untersuchungsberichtesuche_Formular.html' if src == 'DE' else None), url_search=src == 'DE' and not SUST_URLS.get(c['id']), op=c.get('operation'), onboard=None, hours=None))

# UK (when ready)
uk = '/home/claude/uk/final.json'
if os.path.exists(uk):
    for c in json.load(open(uk)):
        cases.append(dict(id='uk-' + hashlib.md5(c['slug'].encode()).hexdigest()[:12], src='UK', date=c.get('date'), place=c.get('place'), cc=c.get('accident_country') or 'GB',
            lat=c.get('lat'), lng=c.get('lng'), exact=c.get('coord_source') == 'report', aircraft=c.get('aircraft'),
            reg=', '.join(c.get('registrations') or []) or None, cat=c.get('category'), injury=c.get('injury'), fat=c.get('fatalities'),
            weather=c.get('weather'), age=c.get('pilot_age'), headline=c.get('headline'), summary=c.get('summary'), lesson=c.get('lesson'),
            pc=c.get('probable_cause_en'), pc_note=None, phase=c.get('phase'), cause=c.get('cause'), theme=c.get('primary_theme'),
            url='https://www.gov.uk' + c['link'], op=c.get('operation'), onboard=c.get('on_board'), hours=c.get('pilot_hours')))

fr = '/home/claude/fr/final.json'
if os.path.exists(fr):
    for c in json.load(open(fr)):
        cases.append(dict(id='fr-' + hashlib.md5((c['path'] + c['cid']).encode()).hexdigest()[:12], src='FR', date=c.get('date'), place=c.get('place'), cc=c.get('accident_country') or 'FR',
            lat=c.get('lat'), lng=c.get('lng'), exact=False, aircraft=c.get('aircraft'),
            reg=', '.join(c.get('registrations') or []) or None, cat=c.get('category'), injury=c.get('injury'), fat=c.get('fatalities'),
            weather=c.get('weather'), age=c.get('pilot_age'), headline=c.get('headline'), summary=c.get('summary'), lesson=c.get('lesson'),
            pc=c.get('probable_cause_en'), pc_note='Translated from the French report', phase=c.get('phase'), cause=c.get('cause'), theme=c.get('primary_theme'),
            url='https://bea.aero' + c['path'], op=c.get('operation'), onboard=c.get('on_board'), hours=c.get('pilot_hours')))
af = '/home/claude/au/final.json'
if os.path.exists(af):
    for c in json.load(open(af)):
        cases.append(dict(id='au-' + c['cid'], src='AU', date=c.get('date'), place=c.get('place'), cc=c.get('accident_country') or 'AU',
            lat=c.get('lat'), lng=c.get('lng'), exact=False, aircraft=c.get('aircraft'), reg=', '.join(c.get('registrations') or []) or None, cat=c.get('category'),
            injury=c.get('injury'), fat=c.get('fatalities'), weather=c.get('weather'), age=c.get('pilot_age'), headline=c.get('headline'), summary=c.get('summary'), lesson=c.get('lesson'),
            pc=c.get('probable_cause_en'), pc_note=None, phase=c.get('phase'), cause=c.get('cause'), theme=c.get('primary_theme'), url=c.get('url'),
            op=c.get('operation'), onboard=c.get('on_board'), hours=c.get('pilot_hours')))
wf = '/home/claude/world/final.json'
if os.path.exists(wf):
    have = {(c.get('date'), c.get('fat') or 0) for c in cases if (c.get('fat') or 0) >= 5}
    us_days = {c.get('date') for c in cases if c['src'] == 'US' and c.get('op') in ('airline', 'commercial')}
    for c in json.load(open(wf)):
        f = c.get('fatalities') or 0
        if any((c.get('date'), f + d) in have for d in range(-3, 4)): continue
        if c.get('accident_country') == 'US' and c.get('date') in us_days: continue
        cases.append(dict(id='w-' + hashlib.md5((c['wd'] + c.get('cid', '')).encode()).hexdigest()[:12], src='W', date=c.get('date'), place=c.get('place'), cc=c.get('accident_country'),
            lat=c.get('lat'), lng=c.get('lng'), exact=False, aircraft=c.get('aircraft'), reg=', '.join(c.get('registrations') or []) or None, cat=c.get('category'),
            injury=c.get('injury'), fat=f, weather=c.get('weather'), age=c.get('pilot_age'), headline=c.get('headline'), summary=c.get('summary'), lesson=c.get('lesson'),
            pc=c.get('probable_cause_en'), pc_note=None, phase=c.get('phase'), cause=c.get('cause'), theme=c.get('primary_theme'), url=c.get('url'),
            op=c.get('operation'), onboard=c.get('on_board'), hours=c.get('pilot_hours'), auth_name=c.get('authority')))
nrf = '/home/claude/world/norep_final.json'
if os.path.exists(nrf):
    have = {(c.get('date'), c.get('fat') or 0) for c in cases if (c.get('fat') or 0) >= 1}
    seen_nr = set()
    for c in json.load(open(nrf)):
        f = c.get('deaths') or 0
        key = (c['name'], c['date'])
        if key in seen_nr or any((c['date'], f + d) in have for d in range(-3, 4)): continue
        seen_nr.add(key)
        parts = []
        op, ty = c.get('operator'), c.get('type')
        if op or ty: parts.append('A ' + (ty or 'aircraft') + (' operated by ' + op if op else '') + (' was flying from ' + c['origin'] + ' to ' + c['destination'] if c.get('origin') and c.get('destination') else '') + '.')
        if c.get('site'): parts.append('The accident happened at ' + c['site'] + '.')
        if f: parts.append(str(f) + (' person' if f == 1 else ' people') + ' died.')
        parts.append('No public final investigation report is available, so Wingtale has not analysed this case.')
        cases.append(dict(id='nr-' + hashlib.md5((c['name'] + c['date']).encode()).hexdigest()[:12], src='NR', date=c['date'], place=c.get('site'), cc=c.get('cc'),
            lat=c.get('lat'), lng=c.get('lng'), exact=False, aircraft=ty, reg=', '.join(c['reg']) if isinstance(c.get('reg'), list) else c.get('reg'), cat='helicopter' if re.search(r'helicop|\bH1[2-7]\d|\bAS ?3[35]|\bEC ?1[2-7]|\bBell \d|\bMi-\d|Sikorsky|Robinson R|\bAW ?1\d\d|\bS-\d\d|Eurocopter|Dhruv|Ka-\d', (ty or '') + ' ' + c['name'], re.I) else 'airplane',
            injury='fatal' if f else 'unknown', fat=f, weather=None, age=None, headline=(lambda nm: nm + (', ' + ty if ty and ty.split()[0].lower() not in nm.lower() else ''))(re.sub(r'^\d{4} ', '', c['name'])), summary=' '.join(parts), lesson=None,
            pc=None, pc_note=None, phase=None, cause=None, theme=None, url='https://en.wikipedia.org/wiki/' + (c.get('wiki') or c['name']).replace(' ', '_'),
            op='airline', onboard=None, hours=None, wiki_sum=None if not c.get('summary_wiki') or len(c['summary_wiki']) < 30 or re.search(r'under investigation|^unknown', c['summary_wiki'], re.I) else c['summary_wiki'], nr=True, report_url=c.get('url'), auth_name=c.get('authority')))
PLACE_EN = json.load(open(os.path.join(os.path.dirname(__file__), 'place_en.json')))
def sector(c):
    op = c.get('op') or ''
    if c['src'] == 'US' and not op: return 'g'
    if c.get('cat') in ('ultralight', 'gyrocopter', 'glider', 'motorglider', 'light sport / weight shift'): return 'g' if op != 'aerial_work' else 'o'
    if op in ('private', 'training'): return 'g'
    if op in ('airline', 'commercial'): return 'c'
    return 'o'
for c in cases:
    if c['src'] in ('CH', 'DE', 'AT', 'FR') and c.get('place') in PLACE_EN: c['place'] = PLACE_EN[c['place']]
    c['sector'] = sector(c)
for c in cases:
    if c.get('age') is not None and not (14 <= c['age'] <= 95): c['age'] = None
    if c.get('hours') is not None and not (0 < c['hours'] < 40000): c['hours'] = None
cases = [c for c in cases if c.get('headline') and (c.get('date') or '') >= ('1990' if c.get('sector') == 'c' else '2000')]
seen = set(); ded = []
for c in cases:
    k = (c['src'], c.get('date'), (c.get('reg') or '').replace('-', '').upper())
    if c.get('reg') and k in seen: continue
    seen.add(k); ded.append(c)
cases = ded
for c in cases:
    if c['cc'] == 'US' and c.get('place') and re.search(r',\s*,', c['place']): c['place'] = re.sub(r',\s*,', ',', c['place'])
    c['place'] = clean_place(c.get('place'), c.get('cc'))
    if c.get('lat') is None and c.get('place'):
        g = GEO.get(c['place'] + ' | ' + (CC.get(c.get('cc')) or c.get('cc') or ''))
        if g: c['lat'], c['lng'] = g
    fixpos(c)
EU = {'CH','DE','AT','FR','GB','IT','ES','NL','BE','PL','CZ','HR','SI','DK','NO','SE','IE','PT','GR','HU','LI','LU','MC','MT','CY','IS','FI','RO','BG','RS','SK','IM','GG','JE','LT','LV','EE','GI','FO'}
for c in cases:
    # privacy: no person-related details for private flying in Europe
    if c['sector'] != 'c' and c.get('cc') in EU:
        c['age'] = None; c['hours'] = None; c['reg'] = None
        for k in ('summary', 'headline', 'lesson', 'pc'):
            if c.get(k):
                c[k] = re.sub(r'\b(an? )?\d{2}[- ]year[- ]old ', lambda m: ('an ' if m.group(1) and m.group(1).startswith('an') else 'a ') if m.group(1) else '', c[k])
                c[k] = re.sub(r'\b(registered|registration) [A-Z]{1,2}-[A-Z0-9]{3,5}\b,? ?', '', c[k])
                c[k] = re.sub(r',? ?\b(HB|D|OE|F|G|I|EC|PH|OO|SP|OK|9A|S5|OY|LN|SE|EI|CS|SX|HA)-[A-Z0-9]{3,5}\b', '', c[k])
    # no pilot age or hours anywhere in the app
    c['age'] = None; c['hours'] = None
ids = [c['id'] for c in cases]; assert len(ids) == len(set(ids)), 'duplicate ids'
cases.sort(key=lambda c: c.get('date') or '', reverse=True)
INJ = {'fatal': 3, 'serious': 2, 'minor': 1, 'none': 0}
index = []
chunks = {}
for c in cases:
    h = int(hashlib.md5(c['id'].encode()).hexdigest(), 16) % 64
    c['chunk'] = h
    lat = round(c['lat'], 4) if c.get('lat') is not None else None
    lng = round(c['lng'], 4) if c.get('lng') is not None else None
    index.append([c['id'], lat, lng, c.get('date'), INJ.get(c.get('injury'), -1), c.get('fat') or 0, c['headline'],
                  c.get('place'), c.get('cc'), c.get('aircraft'), c.get('reg'), c.get('cat'), h, c['sector'], 1 if c.get('nr') else 0])
    d = {k: v for k, v in c.items() if v is not None and k not in ('chunk',)}
    d['auth'] = AUTH.get(c['src']) or ((c.get('auth_name') or 'Investigation board').split(' (')[0][:40], c.get('auth_name') or 'National investigation authority')
    d['country'] = CC.get(c.get('cc'), c.get('cc'))
    chunks.setdefault(h, {})[c['id']] = d

json.dump({'countries': CC, 'rows': index}, open(os.path.join(OUT, 'index.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
for h, d in chunks.items():
    json.dump(d, open(os.path.join(OUT, 'c', '%02d.json' % h), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(index), 'cases', sum(1 for r in index if r[1] is None), 'without pin')
