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
    p = re.sub(r'\b(?:[A-Z]{1,2}-)?\d{4,5}\s+(?=[A-ZÄÖÜ][a-zäöü])', '', p)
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

HB = json.load(open(os.path.join(os.path.dirname(__file__), 'us_homebuilt.json')))
USFIX = json.load(open(os.path.join(os.path.dirname(__file__), 'us_datefix.json')))
for c in cases:
    if c['src'] == 'US' and c['id'][3:] in USFIX: c['date'] = USFIX[c['id'][3:]]
    hbm = HB.get(c['id'][3:]) if c['src'] == 'US' else None
    if hbm and len(hbm['make'].split()) >= 2 and not re.search(r'aircraft|aero|avia|kit|inc|corp|ltd|llc|van.?s|lancair|glasair|zenith|rans|sonex|kitfox|avid|murphy|europa|rutan|pietenpol|quicksilver|titan|just|cub|bearhawk|velocity|sling|searey|progressive|aerospace|industries|company|works|design|engineering|/', hbm['make'], re.I):
        mk = hbm['make']
        c['aircraft'] = 'Homebuilt ' + hbm['model']
        pat = re.compile(r'\b' + re.escape(mk) + r'\b', re.I)
        variants = {mk, mk.title()}
        for k in ('headline', 'summary', 'lesson', 'pc'):
            if c.get(k): c[k] = pat.sub('homebuilt', c[k]); c[k] = c[k][0].upper() + c[k][1:]
    if c['src'] == 'US' and c.get('cc') in ('BF', 'AQ'): c['cc'] = {'BF': 'BS', 'AQ': 'AS'}[c['cc']]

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
    LEAD = {'US': 'US', 'UK': 'GB', 'FR': 'FR', 'AU': 'AU', 'CH': 'CH', 'DE': 'DE', 'AT': 'AT'}
    have = {(c.get('date'), c.get('fat') or 0) for c in cases if (c.get('fat') or 0) >= 5 and LEAD.get(c['src']) == c.get('cc')}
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
    for c in json.load(open(nrf)) + (json.load(open('/home/claude/world/wd_extra.json')) if os.path.exists('/home/claude/world/wd_extra.json') else []):
        f = c.get('deaths') or 0
        key = (c['name'], c['date'])
        if key in seen_nr or any((c['date'], f + d) in have for d in range(-3, 4)): continue
        seen_nr.add(key)
        parts = []
        op, ty = c.get('operator'), c.get('type')
        if op or ty:
            noun = ty or 'aircraft'
            art = 'An' if re.match(r'[AEIOU]', noun) and not re.match(r'(Eu|U[a-z]?[^aeiou])', noun) else 'A'
            route_ = ' flying from ' + c['origin'] + ' to ' + c['destination'] if c.get('origin') and c.get('destination') else ''
            parts.append(art + ' ' + noun + (' operated by ' + op if op else '') + (' was' + route_ if route_ else ' was involved') + '.')
        if c.get('site'): parts.append('The accident happened ' + (c['site'][0].lower() + c['site'][1:] if re.match(r'(near|over|off|in|on|at|south|north|east|west|about) ', c['site'], re.I) else 'at ' + c['site']) + '.')
        if f: parts.append(str(f) + (' person' if f == 1 else ' people') + ' died.')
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
for c in cases:
    if c['sector'] == 'c' and c.get('cat') in ('helicopter', 'balloon', 'other', 'airship', 'gyrocopter'): c['sector'] = 'o'
OVR = json.load(open(os.path.join(os.path.dirname(__file__), 'overrides.json')))
cases = [c for c in cases if not OVR.get(c['id'], {}).get('_delete')]
for c in cases:
    for k, v in OVR.get(c['id'], {}).items(): c[k] = v
    for k in ('summary', 'place', 'headline', 'lesson', 'wiki_sum'):
        if c.get(k) and '{{' in c[k]:
            t = re.sub(r'\{\{(?:cvt|convert)\|([\d.,]+)\|([A-Za-z]+)[^{}]*\}\}', r'\1 \2', c[k])
            c[k] = re.sub(r'\s*\{\{[^{}]*\}\}', '', t).strip()
    for k in ('summary', 'lesson'):
        if c.get(k): c[k] = re.sub(r'\bactually ', '', c[k]); c[k] = re.sub(r'\b(an? |the )?(\d{2})[- ]year[- ]old ', lambda m: 'a ' if (m.group(1) or '') in ('a ', 'an ') else (m.group(1) or ''), c[k]); c[k] = re.sub(r',? \(?aged \d{1,2}(?:,? (?:and|&) \d{1,2})?\)?,?', '', c[k])
# cross source duplicates: same registration within one day, keep the strongest record
def _prio(c):
    lead = {'US': 'US', 'GB': 'UK', 'FR': 'FR', 'AU': 'AU', 'CH': 'CH', 'DE': 'DE', 'AT': 'AT'}.get(c.get('cc'))
    return (0 if c.get('nr') else 1, 1 if c['src'] == lead or c['src'] == 'W' else 0, len(c.get('summary') or ''))
def _regs(c): return {re.sub(r'[^A-Z0-9]', '', r.upper()) for r in re.split(r'[,/;]| and ', c.get('reg') or '') if len(re.sub(r'[^A-Z0-9]', '', r.upper())) >= 4}
from datetime import date as _dt
def _day(c):
    try: return _dt.fromisoformat(c['date'][:10]).toordinal()
    except Exception: return None
groups = {}
for c in cases:
    for rg in _regs(c): groups.setdefault(rg, []).append(c)
drop = set()
for rg, lst in groups.items():
    if len(lst) < 2: continue
    lst = sorted(lst, key=_prio, reverse=True)
    for i, a in enumerate(lst):
        if a['id'] in drop: continue
        for b in lst[i + 1:]:
            if b['id'] in drop or _day(a) is None or _day(b) is None: continue
            if abs(_day(a) - _day(b)) <= 1: drop.add(b['id'])
# no-report cases that duplicate another case by date and fatalities
keyfat = {}
for c in sorted(cases, key=_prio, reverse=True):
    if not c.get('fat') or _day(c) is None: continue
    hit = any((_day(c) + d, c['fat']) in keyfat for d in (-1, 0, 1))
    if hit and c.get('nr'): drop.add(c['id'])
    keyfat[(_day(c), c['fat'])] = c['id']
print('dropped duplicates', len(drop)); json.dump(sorted(drop), open('/tmp/dropped.json', 'w'))
cases = [c for c in cases if c['id'] not in drop]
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
    if c.get('place'): c['place'] = re.sub(r'(?<=\w )(Of|In|Near|From|At|And|On)(?= )', lambda m: m.group(1).lower(), c['place'])
EU = {'RE','GP','MQ','GF','NC','PF','PM','YT','BL','MF','WF','CH','DE','AT','FR','GB','IT','ES','NL','BE','PL','CZ','HR','SI','DK','NO','SE','IE','PT','GR','HU','LI','LU','MC','MT','CY','IS','FI','RO','BG','RS','SK','IM','GG','JE','LT','LV','EE','GI','FO'}
for c in cases:
    # privacy: no person-related details for private flying in Europe
    if c['sector'] != 'c' and c.get('cc') in EU:
        c['age'] = None; c['hours'] = None; c['reg'] = None
        for k in ('summary', 'headline', 'lesson', 'pc'):
            if c.get(k):
                c[k] = re.sub(r'\b([Aa]n? )?\d{2}[- ]year[- ]old ', lambda m: (m.group(1)[0] + ' ') if m.group(1) else '', c[k])
                c[k] = re.sub(r',? (who had|with|having) (about |around |some |only |nearly |almost |over |just )?[\d,.]+ (total )?(flight )?hours( of (total )?(flying|flight)( time| experience)?| in total| total)?(?= |,|\.)', '', c[k])
                c[k] = re.sub(r'\b[Aa]n (?=pilot|private|student|flight instructor)', lambda m: m.group(0)[0] + ' ', c[k])
                c[k] = re.sub(r'\b(registered|registration) [A-Z]{1,2}-[A-Z0-9]{3,5}\b,? ?', '', c[k])
                RG = r'(?:HB|D|OE|F|G|I|EC|PH|OO|SP|OK|9A|S5|OY|LN|SE|EI|CS|SX|HA|OM|YR|LZ|ES|YL|LY|OH)-[A-Z0-9]{3,5}\b'
                c[k] = re.sub(r'\b(the|of|by|and|with|between|from|to|on|in|that|which|whose)\s+' + RG, lambda m: m.group(1) + (' aircraft' if m.group(1).lower() == 'the' else ' the other aircraft'), c[k])
                c[k] = re.sub(r'\b' + RG + r'\s+(?=(?:was|had|took|landed|collided|crashed|flew|struck|hit|made|did|were|is)\b)', 'the aircraft ', c[k])
                c[k] = re.sub(r',? ?\b' + RG, '', c[k])
    # no pilot age or hours anywhere in the app
    c['age'] = None; c['hours'] = None
import html as _html, unicodedata as _ud
def fold(x): return _ud.normalize('NFKD', x or '').encode('ascii', 'ignore').decode().lower()
def _guess(c):
    t = ' '.join(str(c.get(k) or '') for k in ('headline', 'summary', 'wiki_sum')).lower()
    if not c.get('cause'):
        for pat, ca in ((r'shot down|missile|hijack|bomb|terror', None), (r'mid-?air|collided with an? (aircraft|helicopter|plane)|airprox|near[- ]miss|near[- ]collision', 'midair'),
                        (r'fuel (starvation|exhaustion)|ran out of fuel|out of fuel', 'fuel_exhaustion'), (r'into (a |the )?(mountain|hill|terrain|hillside|ridge)|controlled flight into terrain|cfit', 'cfit'),
                        (r'overran|overshot the runway|runway excursion|veered off the runway|ran off the (end of the )?runway', 'landing_error'), (r'\bicing\b|thunderstorm|wind ?shear|severe turbulence', 'weather'),
                        (r'engine fail|lost an engine|engine fire|engine (separated|exploded)', 'engine_failure')):
            if re.search(pat, t):
                if ca: c['cause'] = ca
                break
    if not c.get('phase'):
        for pat, ph in ((r'after take-?off|during take-?off|on take-?off|shortly after departing|climb', 'takeoff'), (r'on (final )?approach|during (the )?approach|short of the runway', 'approach'), (r'on landing|during landing|touch(ed)? down', 'landing'), (r'cruis', 'cruise')):
            if re.search(pat, t): c['phase'] = ph; break
for c in cases:
    if c.get('nr') or (c['src'] in ('CH', 'DE', 'AT') and not c.get('cause')): _guess(c)
    if c.get('aircraft'):
        a_ = re.sub(r'\s{2,}', ' ', c['aircraft']).strip()
        a_ = re.sub(r'\bMcdonnell\b', 'McDonnell', a_); a_ = re.sub(r'\bDehavilland\b', 'De Havilland', a_)
        c['aircraft'] = a_
    for k in ('summary', 'headline', 'lesson', 'pc', 'kw', 'wiki_sum', 'place'):
        v = c.get(k)
        if not v or not isinstance(v, str): continue
        v = re.sub(r'\bMcdonnell\b', 'McDonnell', v); v = re.sub(r'\bDehavilland\b', 'De Havilland', v); v = v.replace('South Arero', 'South Aero')
        v = _html.unescape(_html.unescape(v)).replace('\xa0', ' ')
        v = re.sub(r'\{\{(?:efn|refn)\|.*?(?:\}\}|(?=\s(?:was|were)\s))', '', v)
        while '{{' in v:
            v2 = re.sub(r'\{\{[^{}]*\}\}', '', v)
            if v2 == v: v = v.replace('{{', ''); break
            v = v2
        v = re.sub(r'happened at In-air;? ?near', 'happened in flight near', v)
        v = re.sub(r'\s*The accident happened at \|[^.]*\.', '', v)
        if k != 'place': v = re.sub(r'\b(the|a|an|in|on|of|to|and|at|for|with|by|was|were|from) \1\b', r'\1', v, flags=re.I)
        v = re.sub(r' to \| \w+ = [^.]*\.', '.', v); v = re.sub(r'\s*\|\s*\w+\s*=\s*[^.]*', '', v)
        v = re.sub(r'\s*<br\s*/?>\s*', ' ', v); v = re.sub(r'<[^>]{1,200}>', '', v)
        v = re.sub(r'\.{2,}(?!\.)', '.', v); v = re.sub(r'\s+([.,])', r'\1', v); v = re.sub(r'\bA aircraft\b', 'An aircraft', v)
        v = re.sub(r'^An? aircraft operated by (.+?) was involved\.\s*', r'The aircraft was operated by \1. ', v)
        c[k] = re.sub(r'\s{2,}', ' ', v).strip()
    if c.get('place'):
        pv = re.sub(r'^\|.*?=\s*', '', c['place']).strip()
        if '=' in pv or not pv: pv = None
        if pv: pv = re.sub(r'(Airport|Aerodrome)(?=[A-Z])', r'\1, ', pv)
        c['place'] = pv
    if c.get('nr') and not OVR.get(c['id'], {}).get('headline') and c.get('headline'):
        base = c['headline'].split(',')[0].strip()
        base = re.sub(r'\s+(crash|accident|disaster|disappearance|shootdown|bombing|incident)$', '', base, flags=re.I)
        t = ' '.join(str(c.get(k) or '') for k in ('summary', 'wiki_sum')).lower()
        if re.search(r'collision', base, re.I): verb = ''
        elif re.search(r'shot down|missile', t): verb = 'is shot down'
        elif c.get('cause') == 'midair': verb = 'collides in midair'
        elif (c.get('fat') or 0) > 0: verb = 'crashes' + {'takeoff': ' after takeoff', 'climb': ' after takeoff', 'approach': ' on approach', 'landing': ' on landing', 'cruise': ' en route'}.get(c.get('phase'), '')
        elif re.search(r'diverted|emergency landing|landed safely|returned to|in-?air', t + ' ' + (c.get('place') or '').lower()): verb = 'serious incident'
        else: verb = 'accident'
        parts = [x.strip() for x in (c.get('place') or '').split(',') if x.strip() and x.strip().lower() != 'near']
        pl = re.sub(r'^in-?air;?\s*', '', (parts[0] if parts else '').split(';')[-1].strip(), flags=re.I)
        pl = re.sub(r'^\d[\d.,]*\s*(km|kilometers|kilometres|miles|mi|nm)\b.*?\b(from|of)\s+', 'near ', pl, flags=re.I)
        if re.match(r'(?i)^(past|approx|about|between|cornfield|\d)', pl) or '=' in pl: pl = ''
        ac = c.get('aircraft') or ''
        acw = fold(ac).split(' ')[0] if ac else ''
        dup = acw in fold(base) or any(w in fold(base) for w in fold(ac).split(' ') if re.search(r'\d', w))
        h = base + (' ' + ac if ac and verb and not dup else '') + (' ' + verb if verb else '')
        if pl and fold(re.sub(r'^(near|off|over|in|at)\s+', '', pl, flags=re.I)) not in fold(h):
            if re.match(r'(?i)^(near|off|over|in|at)\b', pl): h += ' ' + pl[0].lower() + pl[1:]
            else: h += (' at ' if re.search(r'airport|aerodrome|airfield', pl, re.I) else ' near ') + pl
        c['headline'] = h
def _sent(t):
    letters = [ch for ch in t if ch.isalpha()]
    if len(letters) < 20 or sum(ch.isupper() for ch in letters) / len(letters) < 0.6: return t
    t = t.lower()
    t = re.sub(r'(^|[.!?]\s+)([a-z])', lambda m: m.group(1) + m.group(2).upper(), t)
    for w in ('ntsb', 'faa', 'atc', 'vfr', 'ifr', 'imc', 'vmc', 'cfi', 'gps', 'ils', 'vor', 'dme', 'agl', 'msl', 'egpws', 'taws', 'tcas', 'ntsb'):
        t = re.sub(r'\b' + w + r'\b', w.upper(), t)
    return re.sub(r'\bi\b', 'I', t)
for c in cases:
    for k in ('pc', 'summary', 'headline', 'lesson'):
        if c.get(k): c[k] = _sent(c[k])
for c in cases:
    t_ = ' '.join(str(c.get(k) or '') for k in ('pc', 'summary', 'headline')).lower()
    if c.get('cause') in ('other', 'undetermined', 'unknown') or (c.get('cause') is None and not c.get('nr')):
        if re.search(r'(?<!wake )turbulen|\bhail\b|lightning|mountain wave|wind ?shear|microburst|icing|ice accretion|thunderstorm', t_) and 'wake turbulence' not in t_: c['cause'] = 'weather'
        elif re.search(r'(power ?line|wire|tree|bird|deer|elk|animal|vehicle|fence|pole|tower|antenna|crane)s? (strike|struck)|struck (a |an |the )?(power ?line|wire|tree|bird|deer|animal|vehicle|fence|pole|tower)|collided with (a |an |the )?(power ?line|wire|tree|bird|deer|vehicle|fence|pole|tower)|bird ?strike', t_): c['cause'] = 'collision_with_object'
        elif c.get('cause') in ('other', 'undetermined', 'unknown'): c['cause'] = None
    if c.get('cat') == 'airplane single engine' and re.search(r'boeing 7\d7|airbus a3\d\d|embraer|crj|cl-?600|md-?[89]\d|dc-?(9|10)|bombardier|gulfstream|citation|learjet|falcon|challenger|hawker', (c.get('aircraft') or '').lower()): c['cat'] = 'airplane multi engine'
    if c['src'] == 'US' and c.get('place'):
        pl_ = c['place']
        pl_ = re.sub(r',\s*AO$', ', Atlantic Ocean', pl_); pl_ = re.sub(r',\s*PO$', ', Pacific Ocean', pl_); pl_ = re.sub(r',\s*GM$', ', Gulf of Mexico', pl_)
        if re.search(r',\s*CB$', pl_): pl_ = re.sub(r',\s*CB$', '', pl_) + (', US Virgin Islands' if re.search(r'thomas|croix|john|charlotte', pl_, re.I) else '')
        if re.search(r',\s*OF$', pl_): pl_ = re.sub(r',\s*OF$', '', pl_)
        c['place'] = pl_
    if c.get('phase') in ('unknown', 'other', ''): c['phase'] = None
    if c.get('lesson') and re.search(r'(report|investigation|ATSB|NTSB|AAIB|BEA)\b[^.]{0,80}\b(could not|states no|does not state|no findings|not determine)|so the general point|pilots should look to', c['lesson'], re.I): c['lesson'] = None
    if c.get('cc') in EU and c['sector'] != 'c':
        for k_ in ('summary', 'pc', 'lesson', 'headline'):
            if c.get(k_):
                c[k_] = re.sub(r'\b([Aa]n? )?(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[- ]year[- ]old ', lambda m: (m.group(1)[0] + ' ') if m.group(1) else '', c[k_])
                c[k_] = re.sub(r',? (who had|with|having|had) (about |around |some |only |nearly |almost |over |just )?[\d,.]{2,}\+? (total )?(flight |flying )?hours( of (total )?(flying|flight)( time| experience)?| in total| total)?(?= |,|\.)', '', c[k_])
    for k_ in ('pc', 'summary', 'lesson', 'headline'):
        v_ = c.get(k_)
        if v_:
            v_ = re.sub(r'\b([Aa])n (?=(?!hour|honest|heir|honou)[bcdfghjklmnpqrstvwxyz][a-z])', r'\1 ', v_)
            c[k_] = v_[0].upper() + v_[1:]
    if c['src'] == 'AU' and not c.get('pc') and c.get('lesson') and re.search(r'\bGPS\b|memory|final report|consult|published no findings|assist|download|recorder', c['lesson']): c['lesson'] = None
NUMW = {'two': 2, 'both': 2, 'three': 3, 'four': 4, 'five': 5}
for c in cases:
    if c.get('injury') == 'fatal' and c.get('fat') == 0:
        m = re.search(r'\b(two|both|three|four|five)\b[^.]{0,40}\b(died|killed|fatally)', c.get('summary') or '', re.I)
        c['fat'] = NUMW[m.group(1).lower()] if m else 1
ids = [c['id'] for c in cases]; assert len(ids) == len(set(ids)), 'duplicate ids'
cases.sort(key=lambda c: c.get('date') or '', reverse=True)
# flight names and airline codes for search, from the Wikipedia notable list
IATA = {'Air France':'AF','Lufthansa':'LH','Germanwings':'4U','Swissair':'SR','Crossair':'LX','Swiss International Air Lines':'LX','British Airways':'BA','American Airlines':'AA','United Airlines':'UA','Delta Air Lines':'DL','US Airways':'US','Northwest Airlines':'NW','Continental Airlines':'CO','Alaska Airlines':'AS','Southwest Airlines':'WN','TWA':'TW','Trans World Airlines':'TW','Colgan Air':'9L','Comair':'OH','Asiana Airlines':'OZ','Korean Air':'KE','Malaysia Airlines':'MH','Singapore Airlines':'SQ','China Airlines':'CI','China Eastern Airlines':'MU','China Southern Airlines':'CZ','Air China':'CA','Japan Airlines':'JL','All Nippon Airways':'NH','Garuda Indonesia':'GA','Lion Air':'JT','Indonesia AirAsia':'QZ','AirAsia':'AK','Ethiopian Airlines':'ET','Kenya Airways':'KQ','EgyptAir':'MS','Turkish Airlines':'TK','Emirates':'EK','Flydubai':'FZ','Air India':'AI','Air India Express':'IX','Pakistan International Airlines':'PK','Aeroflot':'SU','Air Canada':'AC','Qantas':'QF','Spanair':'JK','TAM Airlines':'JJ','Gol Transportes Aéreos':'G3','LaMia':'LMI','Yeti Airlines':'YT','Jeju Air':'7C','Ukraine International Airlines':'PS','Iran Air':'IR','Air Algérie':'AH','Flash Airlines':'FSH','Helios Airways':'ZU','West Caribbean Airways':'YH','Air Moldova':'9U','Ryanair':'FR','Atlas Air':'5Y','UPS Airlines':'5X','FedEx Express':'FX','Kalitta Air':'K4','Jeju':'7C','PSA Airlines':'OH','Azerbaijan Airlines':'J2','Voepass Linhas Aéreas':'2Z','Air Astana':'KC','Saudi Arabian Airlines':'SV','Sriwijaya Air':'SJ','Adam Air':'KI','Mandala Airlines':'RI','TransAsia Airways':'GE','Air Inter':'IT','Birgenair':'KT','Aeroperú':'PL','Copa Airlines':'CM','Avianca':'AV','Air Florida':'QH','Sukhoi':'SU','Hapag-Lloyd':'HF','Air Transat':'TS'}
nots = []
for f in ('notable.json', 'notable90.json', 'notable_remaining.json'):
    fp = '/home/claude/world/' + f
    if os.path.exists(fp): nots += json.load(open(fp))
from datetime import date as _d
def _dd(a, b):
    try: return abs((_d.fromisoformat(a) - _d.fromisoformat(b)).days)
    except Exception: return 99
by_date = {}
for c in cases: by_date.setdefault((c.get('date') or '')[:7], []).append(c)
nm_hit = 0
for n in nots:
    if not n.get('name') or not n.get('date'): continue
    dn = int(n.get('deaths') or 0)
    regs = set(n.get('reg') or []) if isinstance(n.get('reg'), list) else set()
    opw = [w for w in re.findall(r'[A-Za-zÀ-ÿ]{4,}', (n.get('operator') or '') + ' ' + n['name'].split(' Flight')[0]) if w.lower() not in ('airlines', 'airways', 'flight', 'international', 'behalf', 'aviation', 'express', 'connection', 'crash', 'collision')]
    def _ok(c):
        if _dd(c.get('date'), n['date']) > 1: return False
        if regs and c.get('reg') and any(r in c['reg'] for r in regs): return True
        txt = ' '.join(str(c.get(k) or '') for k in ('headline', 'summary', 'operator', 'wiki_sum')).lower()
        ok_op = any(w.lower() in txt for w in opw)
        ok_cc = bool(n.get('country')) and n['country'] == c.get('cc')
        ok_fat = dn > 0 and abs((c.get('fat') or 0) - dn) <= max(2, dn * .1)
        fno = re.search(r'Flight (\d+[A-Z]?)', n['name'])
        if re.sub(r'\s*\(.*\)', '', n['name']).lower() in txt: return True
        if fno and re.search(r'\bflight ' + fno.group(1).lower() + r'\b', txt) and (ok_op or ok_cc): return True
        return (ok_fat and (ok_cc or ok_op)) or (ok_op and (ok_cc or ok_fat))
    cand = [c for c in by_date.get(n['date'][:7], []) if _ok(c)]
    if len(cand) != 1: continue
    c = cand[0]
    if c.get('flight_name'): continue
    name = re.sub(r'\s+(shootdown|crash|disappearance|hijacking|accident)$', '', n['name'])
    if not re.search(r'\bFlight\b|\bcollision\b', name, re.I): continue
    c['flight_name'] = name
    c['wiki_title'] = n.get('wikipedia') or n['name']
    kw = [name, re.sub(r'\{\{.*', '', n.get('operator') or '').strip()]
    m = re.match(r'(.+?) Flight (\d+[A-Z]?)', name)
    if m:
        code = IATA.get(m.group(1)) or IATA.get((n.get('operator') or '').split(' on behalf')[0])
        if code: kw += [code + m.group(2), code + ' ' + m.group(2)]
    c['kw'] = ' '.join(k for k in kw if k)
    nm_hit += 1
for c in cases:
    if c.get('flight_name') or c['sector'] != 'c': continue
    m = re.match(r"^((?:[A-Z][\w'.&-]*\s){1,4}[Ff]light \d{1,4}[A-Z]?)\b", c['headline'])
    if m:
        fnm = m.group(1)[0].upper() + m.group(1)[1:].replace(' flight ', ' Flight ')
        fnm = re.sub(r'^(Delta Airlines|Delta) Flight', 'Delta Air Lines Flight', fnm)
        for a_, b_ in (('United Air Lines', 'United Airlines'), ('United', 'United Airlines'), ('Southwest', 'Southwest Airlines'), ('Continental', 'Continental Airlines'), ('Northwest', 'Northwest Airlines'), ('Frontier', 'Frontier Airlines'), ('Egypt Air', 'EgyptAir'), ('US Air', 'USAir'), ('U.S. Air', 'USAir'), ('Air Tran', 'AirTran Airways'), ('Airtran Airways', 'AirTran Airways'), ('Airtran', 'AirTran Airways'), ('Commutair', 'CommutAir'), ('Skywest', 'SkyWest'), ('Envoy Airlines', 'Envoy Air'), ('Swiss Air', 'Swiss')):
            if fnm.startswith(a_ + ' Flight'): fnm = b_ + fnm[len(a_):]; break
        if c['id'] in ('us-NYC98FA092', 'us-SEA96FA061', 'us-CHI01LA082', 'us-SEA08FA135'): continue
        fnm = re.sub(r'^Swiss Flight 17K$', 'Swiss Flight 17', fnm)
        c['flight_name'] = fnm
        c['kw'] = ((c.get('kw') or '') + ' ' + c['flight_name']).strip(); nm_hit += 1
print('flight names matched', nm_hit)
json.dump({c['id']: [c['wiki_title'], c.get('reg') or '', c.get('aircraft') or '', c.get('flight_name')] for c in cases if c.get('wiki_title')}, open('/tmp/wiki_targets.json', 'w'), ensure_ascii=False)
IMGS = json.load(open(os.path.join(os.path.dirname(__file__), 'images.json'))) if os.path.exists(os.path.join(os.path.dirname(__file__), 'images.json')) else {}
for c in cases:
    im = IMGS.get(c['id'])
    if im and os.path.exists(os.path.join(OUT, '..', 'img', c['id'] + '.jpg')):
        c['img'] = {k: im.get(k) for k in ('artist', 'license', 'license_url', 'page', 'exact', 'w', 'h')}
import importlib.util as _ilu
_sp = _ilu.spec_from_file_location('type_rules', os.path.join(os.path.dirname(__file__), 'type_rules.py')); _tr = _ilu.module_from_spec(_sp); _sp.loader.exec_module(_tr)
TIMG = json.load(open(os.path.join(os.path.dirname(__file__), 'type_images.json')))
def type_key(ac):
    a = (ac or '').lower()
    for k, p, q in _tr.TYPES:
        if re.search(p, a): return k
for c in cases:
    if not c.get('img'):
        k = type_key(c.get('aircraft'))
        if k in TIMG: c['img'] = dict(TIMG[k], exact=False, src='t/' + k); c['tp'] = k
RIMG = json.load(open(os.path.join(os.path.dirname(__file__), 'report_images.json'))) if os.path.exists(os.path.join(os.path.dirname(__file__), 'report_images.json')) else {}
for c in cases:
    if c['id'] in RIMG: c['rimg'] = RIMG[c['id']]
LENS = {'weather': 1, 'cfit': 2, 'loss_of_control': 3, 'stall': 3, 'spatial_disorientation': 3, 'engine_failure': 4, 'systems_failure': 4, 'propeller_failure': 4, 'structural_failure': 4, 'landing_gear': 4, 'maintenance': 4,
        'fuel_starvation': 5, 'fuel_exhaustion': 5, 'fuel_contamination': 5, 'midair': 6, 'collision_with_object': 6, 'landing_error': 7, 'takeoff_error': 7, 'pilot_decision': 8, 'impairment': 8, 'navigation_error': 8}
PHASE = {'ground': 1, 'takeoff': 2, 'climb': 3, 'cruise': 4, 'maneuvering': 5, 'approach': 6, 'landing': 7}
def lens(c):
    if c.get('theme') == 'weather' and c.get('cause') not in ('cfit', 'midair'): return 1
    return LENS.get(c.get('cause'), 0)
LONGDIR = '/home/claude/longv/out'
os.makedirs(os.path.join(OUT, 'long'), exist_ok=True)
for c in cases:
    lp = os.path.join(LONGDIR, c['id'] + '.json')
    if os.path.exists(lp):
        lv = json.load(open(lp))
        if lv.get('sections'):
            json.dump(lv, open(os.path.join(OUT, 'long', c['id'] + '.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
            c['long'] = 1
AUTH_SHORT = {'Court of Inquiry': 'Court of Inquiry', 'Aircraft Accident Investigation Committee': 'Accident Investigation Committee', 'Safety Investigation Board, CAA Pakistan': 'CAA Pakistan', 'Iran CAO': 'Iran CAO', 'Malaysian ICAO Annex 13': 'Malaysian Safety Investigation Team', 'Swiss Federal Aircraft Accidents Inquiry': 'Swiss Aircraft Accident Inquiry Board', 'AIPB Nigeria': 'AIPB Nigeria'}
AUTH_CC = {'FR': 'BEA', 'US': 'NTSB', 'RU': 'MAK', 'KZ': 'MAK', 'ID': 'KNKT', 'CH': 'SUST', 'DE': 'BFU', 'GB': 'AAIB', 'CA': 'TSB', 'AU': 'ATSB', 'BR': 'CENIPA', 'IN': 'AAIB India', 'ES': 'CIAIAC', 'IT': 'ANSV', 'JP': 'JTSB', 'KR': 'ARAIB', 'CN': 'CAAC', 'TW': 'ASC', 'NL': 'DSB', 'AT': 'SUB'}
def short_auth(n, cc=None):
    if not n and cc in AUTH_CC: return AUTH_CC[cc]
    n = (n or 'Official').split(' (')[0]
    if len(n) <= 40: return n
    for k, v in AUTH_SHORT.items():
        if n.startswith(k): return v
    return n[:40].rsplit(' ', 1)[0].rstrip(',')
INJ = {'fatal': 3, 'serious': 2, 'minor': 1, 'none': 0}
index = []
chunks = {}
for c in cases:
    h = int(hashlib.md5(c['id'].encode()).hexdigest(), 16) % 64
    c['chunk'] = h
    lat = round(c['lat'], 4) if c.get('lat') is not None else None
    lng = round(c['lng'], 4) if c.get('lng') is not None else None
    index.append([c['id'], lat, lng, c.get('date'), INJ.get(c.get('injury'), -1), c.get('fat') or 0, c['headline'],
                  c.get('place'), c.get('cc'), c.get('aircraft'), c.get('reg'), c.get('cat'), h, c['sector'], 1 if c.get('nr') else 0, c.get('kw') or '', c.get('flight_name') or '', 1 if c.get('img') and not c.get('tp') else 0, lens(c), PHASE.get(c.get('phase'), 0), 1 if c.get('long') else 0, c.get('tp') or ''])
    d = {k: v for k, v in c.items() if v is not None and k not in ('chunk',)}
    d['auth'] = AUTH.get(c['src']) or (short_auth(c.get('auth_name'), c.get('cc')), c.get('auth_name') or 'National investigation authority')
    d['country'] = CC.get(c.get('cc'), c.get('cc'))
    chunks.setdefault(h, {})[c['id']] = d

json.dump({'countries': CC, 'rows': index}, open(os.path.join(OUT, 'index.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
for h, d in chunks.items():
    json.dump(d, open(os.path.join(OUT, 'c', '%02d.json' % h), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(index), 'cases', sum(1 for r in index if r[1] is None), 'without pin')
