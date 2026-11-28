"""Builds the static case data for the app from the checked pipeline outputs.
index.json: one compact row per case for map, list and search.
c/NN.json: full detail, split into 64 chunks by id hash."""
import json, os, hashlib, re

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'data')
os.makedirs(os.path.join(OUT, 'c'), exist_ok=True)

CC = {'US': 'USA', 'CH': 'Switzerland', 'DE': 'Germany', 'AT': 'Austria', 'GB': 'United Kingdom', 'FR': 'France', 'IT': 'Italy',
      'LI': 'Liechtenstein', 'ES': 'Spain', 'NL': 'Netherlands', 'BE': 'Belgium', 'PL': 'Poland', 'CZ': 'Czechia', 'HR': 'Croatia',
      'SI': 'Slovenia', 'DK': 'Denmark', 'NO': 'Norway', 'SE': 'Sweden', 'IE': 'Ireland', 'PT': 'Portugal', 'GR': 'Greece', 'HU': 'Hungary'}
AUTH = {'US': ('NTSB', 'National Transportation Safety Board, USA'), 'CH': ('SUST', 'Swiss Transportation Safety Investigation Board'),
        'DE': ('BFU', 'German Federal Bureau of Aircraft Accident Investigation'), 'AT': ('SUB', 'Austrian Safety Investigation Authority'),
        'UK': ('AAIB', 'UK Air Accidents Investigation Branch')}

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

cases = []

# USA
for c in json.load(open('/home/claude/tierA/full/final.json')):
    lat, lng = num(c.get('lat')), num(c.get('lng'))
    cases.append(dict(id='us-' + c['ntsb_no'], src='US', date=c.get('date'), place=c.get('place'), cc='US',
        lat=lat, lng=lng, exact=lat is not None, aircraft=c.get('aircraft'), reg=c.get('registration'), cat=c.get('category'),
        injury=c.get('injury'), fat=intn(c.get('fatalities')), weather=c.get('weather'), age=intn(c.get('pilot_age')),
        headline=c.get('headline'), summary=c.get('summary'), lesson=c.get('lesson'), pc=c.get('probable_cause'), pc_note=None,
        phase=c.get('phase'), cause=c.get('cause'), theme=c.get('primary_theme'), url=c.get('source_url'), op=None, onboard=None, hours=None))

# DACH
for c in json.load(open('/home/claude/dach/final.json')):
    if not c.get('is_report'):
        continue
    src = {'CH': 'CH', 'DE': 'DE', 'AT': 'AT'}.get(c.get('old_country') or c.get('accident_country'), 'CH')
    lang = {'de': 'German', 'fr': 'French', 'it': 'Italian', 'en': 'English'}.get(c.get('language'), None)
    cases.append(dict(id='dach-' + c['id'][:12], src=src, date=c.get('date'), place=c.get('place'), cc=c.get('accident_country') or src,
        lat=c.get('lat'), lng=c.get('lng'), exact=c.get('coord_source') == 'report', aircraft=c.get('aircraft'),
        reg=', '.join(c.get('registrations') or []) or None, cat=c.get('category'), injury=c.get('injury'), fat=c.get('fatalities'),
        weather=c.get('weather'), age=c.get('pilot_age'), headline=c.get('headline'), summary=c.get('summary'), lesson=c.get('lesson'),
        pc=c.get('probable_cause_en'), pc_note=('Translated from the %s report' % lang) if lang and lang != 'English' else None,
        phase=c.get('phase'), cause=c.get('cause'), theme=c.get('primary_theme'), url=None, op=c.get('operation'), onboard=None, hours=None))

# UK (when ready)
uk = '/home/claude/uk/final.json'
if os.path.exists(uk):
    for c in json.load(open(uk)):
        cases.append(dict(id='uk-' + c['slug'][-40:], src='UK', date=c.get('date'), place=c.get('place'), cc=c.get('accident_country') or 'GB',
            lat=c.get('lat'), lng=c.get('lng'), exact=c.get('coord_source') == 'report', aircraft=c.get('aircraft'),
            reg=', '.join(c.get('registrations') or []) or None, cat=c.get('category'), injury=c.get('injury'), fat=c.get('fatalities'),
            weather=c.get('weather'), age=c.get('pilot_age'), headline=c.get('headline'), summary=c.get('summary'), lesson=c.get('lesson'),
            pc=c.get('probable_cause_en'), pc_note=None, phase=c.get('phase'), cause=c.get('cause'), theme=c.get('primary_theme'),
            url='https://www.gov.uk' + c['link'], op=c.get('operation'), onboard=c.get('on_board'), hours=c.get('pilot_hours')))

cases = [c for c in cases if c.get('headline')]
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
                  c.get('place'), c.get('cc'), c.get('aircraft'), c.get('reg'), c.get('cat'), h])
    d = {k: v for k, v in c.items() if v is not None and k not in ('chunk',)}
    d['auth'] = AUTH.get(c['src'], ('', ''))
    d['country'] = CC.get(c.get('cc'), c.get('cc'))
    chunks.setdefault(h, {})[c['id']] = d

json.dump({'countries': CC, 'rows': index}, open(os.path.join(OUT, 'index.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
for h, d in chunks.items():
    json.dump(d, open(os.path.join(OUT, 'c', '%02d.json' % h), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(index), 'cases', sum(1 for r in index if r[1] is None), 'without pin')
