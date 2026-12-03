"""Writes public/data/globe.json, the sample of accident dots used by the rotating globe (intro and onboarding).
Run after build_data.py:  python3 scripts/build_globe.py"""
import json, random, os
root = os.path.join(os.path.dirname(__file__), '..', 'public', 'data')
rows = json.load(open(os.path.join(root, 'index.json')))['rows']
pts = [(r[1], r[2], r[18] or 0) for r in rows if r[1] is not None and r[2] is not None]
random.seed(7); random.shuffle(pts); pts = pts[:6000]
pts.sort(key=lambda p: p[2])
json.dump({'n': len(rows), 'p': [[round(a * 100), round(b * 100), c] for a, b, c in pts]}, open(os.path.join(root, 'globe.json'), 'w'), separators=(',', ':'))
