import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import './style.css'

type Row = any[]
const I = { id: 0, lat: 1, lng: 2, date: 3, inj: 4, fat: 5, title: 6, place: 7, cc: 8, ac: 9, reg: 10, cat: 11, chunk: 12 }
const BASE = import.meta.env.BASE_URL
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
const ICON = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
  stories: '<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5z"/><path d="M12 6v13"/>',
  you: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  back: '<path d="M15 6l-6 6 6 6"/>', save: '<path d="M6 4h12v17l-6-4-6 4z"/>', chev: '<path d="M9 6l6 6-6 6"/>',
  close: '<path d="M7 7l10 10M17 7L7 17"/>',
}
const ic = (n: keyof typeof ICON, size = 20, fill = 'none') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none">${ICON[n]}</svg>`

let rows: Row[] = []
let countries: Record<string, string> = {}
const chunkCache = new Map<number, Record<string, any>>()
const saved = new Set<string>(load('wt-saved', []))
let dark = load('wt-dark', true)
function load<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch { return d } }
function store(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* private mode */ } }

const app = document.getElementById('app')!
app.innerHTML = `
<div id="mapview"><div id="map" role="application" aria-label="Map of aviation accidents"></div>
  <div class="topbar">
    <button class="search" id="openSearch">${ic('search')}<span>Aircraft, place or registration</span></button>
    <div class="row"><a class="pill" href="#list">${ic('list', 16)}List</a>
      <div class="seg" role="group" aria-label="Map view"><button id="b3d">3D</button><button id="b2d">2D</button></div></div>
    <div class="row"><span class="legend"><span><span class="dot" style="background:#FF4F00"></span>Fatal</span><span><span class="dot" id="lgOther" style="background:#1E3A5F;opacity:.6"></span>Non-fatal</span><span class="sub" id="lgCount"></span></span></div>
  </div>
  <a class="peek hidden" id="peek"></a>
</div>
<div class="screen hidden" id="listview"></div>
<div class="screen hidden" id="caseview"></div>
<div class="screen hidden" id="youview"></div>
<div class="screen hidden" id="storiesview"></div>
<nav class="tabs" aria-label="Main"><a href="#" data-t="map">${ic('map')}Map</a><a href="#stories" data-t="stories">${ic('stories')}Stories</a><a href="#you" data-t="you">${ic('you')}You</a></nav>`

/* ---------- map ---------- */
const STYLE = (d: boolean) => `https://tiles.openfreemap.org/styles/${d ? 'dark' : 'positron'}`
const map = new maplibregl.Map({ container: 'map', style: STYLE(dark), center: dark ? [-42, 44] : [8.2, 46.8], zoom: dark ? 1.15 : 4.5, attributionControl: false })
map.addControl(new maplibregl.AttributionControl({ compact: true }), 'top-right')
map.on('load', () => document.querySelectorAll('.maplibregl-compact-show').forEach(e => e.classList.remove('maplibregl-compact-show')))
let selected: string | null = null

function geo() {
  return { type: 'FeatureCollection', features: rows.map((r, i) => [r, i] as const).filter(([r]) => r[I.lat] != null).map(([r, i]) => ({ type: 'Feature', properties: { i, f: r[I.inj] === 3 ? 1 : 0 }, geometry: { type: 'Point', coordinates: [r[I.lng], r[I.lat]] } })) }
}
function decorate() {
  if (dark) map.setProjection({ type: 'globe' }); else map.setProjection({ type: 'mercator' })
  for (const l of map.getStyle().layers) {
    if (!dark && l.type === 'background') map.setPaintProperty(l.id, 'background-color', '#F7F3EA')
    if (!dark && /water/.test(l.id) && l.type === 'fill') map.setPaintProperty(l.id, 'fill-color', '#E3E1D8')
  }
  if (!rows.length || map.getLayer('pins')) return
  if (!map.getSource('cases')) map.addSource('cases', { type: 'geojson', data: geo() as any, cluster: true, clusterMaxZoom: 6, clusterRadius: 44, clusterProperties: { fat: ['+', ['get', 'f']] } })
  const other = dark ? '#7FB2FF' : '#1E3A5F'
  map.addLayer({ id: 'clusters', type: 'circle', source: 'cases', filter: ['has', 'point_count'], paint: {
    'circle-color': dark ? '#1B1F27' : '#FFFFFF', 'circle-stroke-color': dark ? '#9AA3B2' : '#111111', 'circle-stroke-width': 1.5,
    'circle-radius': ['step', ['get', 'point_count'], 16, 50, 20, 300, 26, 1000, 32] } })
  map.addLayer({ id: 'cluster-count', type: 'symbol', source: 'cases', filter: ['has', 'point_count'], layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-allow-overlap': true }, paint: { 'text-color': dark ? '#FFFFFF' : '#111111' } })
  map.addLayer({ id: 'pins', type: 'circle', source: 'cases', filter: ['!', ['has', 'point_count']], paint: {
    'circle-color': ['case', ['==', ['get', 'f'], 1], '#FF4F00', other],
    'circle-opacity': ['case', ['==', ['get', 'f'], 1], 0.85, dark ? 0.55 : 0.45],
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, ['case', ['==', ['get', 'f'], 1], 2.2, 1.6], 6, ['case', ['==', ['get', 'f'], 1], 4.5, 3.5], 12, 8],
    'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 5, 0, 9, 1], 'circle-stroke-color': dark ? '#0A0D12' : '#FFFFFF' } })
  map.addSource('sel', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
  map.addLayer({ id: 'sel-ring', type: 'circle', source: 'sel', paint: { 'circle-radius': 14, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-width': 2, 'circle-stroke-color': dark ? '#FFFFFF' : '#111111' } })
  map.addLayer({ id: 'sel-dot', type: 'circle', source: 'sel', paint: { 'circle-radius': 6, 'circle-color': '#FF4F00', 'circle-stroke-width': 2, 'circle-stroke-color': '#FFFFFF' } })
  document.getElementById('lgOther')!.style.background = other
  if (selected) select(selected, false)
}
map.on('style.load', decorate)
map.on('idle', () => { if (rows.length && !map.getLayer('pins')) decorate() })
map.on('click', e => {
  if (!map.getLayer('pins')) return
  const p = e.point, R = 22
  const box: [maplibregl.PointLike, maplibregl.PointLike] = [[p.x - R, p.y - R], [p.x + R, p.y + R]]
  const near = (fs: maplibregl.MapGeoJSONFeature[]) => fs.map(f => { const q = map.project((f.geometry as any).coordinates); return { f, d: (q.x - p.x) ** 2 + (q.y - p.y) ** 2 } }).sort((a, b) => a.d - b.d)[0]?.f
  const cl = near(map.queryRenderedFeatures(box, { layers: ['clusters'] }))
  if (cl) {
    (map.getSource('cases') as maplibregl.GeoJSONSource).getClusterExpansionZoom(cl.properties!.cluster_id).then(z => map.easeTo({ center: (cl.geometry as any).coordinates, zoom: z + 0.5 }))
    return
  }
  const hits = map.queryRenderedFeatures(box, { layers: ['pins'] })
  const f = near(hits)
  if (f) {
    const q = map.project((f.geometry as any).coordinates)
    const same = [...new Set(hits.filter(h => { const o = map.project((h.geometry as any).coordinates); return Math.abs(o.x - q.x) < 4 && Math.abs(o.y - q.y) < 4 }).map(h => h.properties!.i as number))]
    if (same.length > 1) pickMany(same.map(i => rows[i]))
    else select(rows[f.properties!.i as number][I.id], false)
  }
  else { selected = null; peek(null) }
})

function setMode(d: boolean, restyle = true) {
  dark = d; store('wt-dark', d)
  document.body.classList.toggle('dark', d)
  document.getElementById('b3d')!.classList.toggle('on', d); document.getElementById('b2d')!.classList.toggle('on', !d)
  if (restyle) map.setStyle(STYLE(d))
}
document.getElementById('b3d')!.onclick = () => { if (!dark) { setMode(true); map.easeTo({ zoom: Math.min(map.getZoom(), 2.5) }) } }
document.getElementById('b2d')!.onclick = () => { if (dark) { setMode(false); if (map.getZoom() < 3) map.easeTo({ zoom: 4 }) } }
document.getElementById('openSearch')!.onclick = () => { location.hash = 'list'; renderList(); (document.getElementById('q') as HTMLInputElement)?.focus() }

const byId = new Map<string, Row>()
function select(id: string, fly = true) {
  const r = byId.get(id); if (!r) return
  selected = id
  const src = map.getSource('sel') as maplibregl.GeoJSONSource | undefined
  if (r[I.lat] != null) {
    src?.setData({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [r[I.lng]!, r[I.lat]!] } }] })
    if (fly) map.easeTo({ center: [r[I.lng]!, r[I.lat]!], zoom: Math.max(map.getZoom(), 7), offset: [0, -100], duration: 600 })
  }
  peek(r)
}
function pickMany(list: Row[]) {
  const p = document.getElementById('peek') as HTMLAnchorElement
  list.sort((a, b) => (b[I.date] || '').localeCompare(a[I.date] || ''))
  p.removeAttribute('href')
  p.innerHTML = `<span class="meta"><b>${list.length} cases at this spot</b><button class="x" aria-label="Close">${ic('close', 18)}</button></span><div class="many">${list.map(r => `<a href="#case/${encodeURIComponent(r[I.id])}"><span class="mono">${esc((r[I.date] || '').slice(0, 4))}</span><span>${esc(r[I.title])}</span></a>`).join('')}</div>`
  p.classList.remove('hidden'); wirePeek()
}
function wirePeek() { const x = document.querySelector('#peek .x') as HTMLElement | null; if (x) x.onclick = e => { e.preventDefault(); e.stopPropagation(); selected = null; peek(null) } }
function peek(r: Row | null) {
  const p = document.getElementById('peek') as HTMLAnchorElement
  if (!r) { p.classList.add('hidden'); (map.getSource('sel') as any)?.setData({ type: 'FeatureCollection', features: [] }); return }
  p.href = '#case/' + encodeURIComponent(r[I.id])
  p.innerHTML = `<span class="meta"><b>${esc(r[I.reg] || '')}</b><span class="sub">${esc(fmtDate(r[I.date]))}</span><button class="x" aria-label="Close">${ic('close', 18)}</button></span>
    <h3>${esc(r[I.title])}</h3><span class="sub">${esc(placeLine(r))}${r[I.fat] ? ` · <span class="killed">${r[I.fat]} killed</span>` : ''}</span>`
  p.classList.remove('hidden'); wirePeek()
}
function fmtDate(d: string | null) { if (!d) return ''; const [y, m, dd] = d.split('-'); return `${dd}.${m}.${y}` }
function placeLine(r: Row) {
  const c = countries[r[I.cc] || ''] || ''; const pl = (r[I.place] || '').trim()
  if (!c) return pl
  if (!pl) return c
  return pl.toLowerCase().includes(c.toLowerCase()) ? pl : `${pl}, ${c}`
}

/* ---------- list ---------- */
const CHIPS: [string, string, (r: Row) => boolean][] = [
  ['Fatal', 'inj', r => r[I.inj] === 3],
  ['Airplane', 'cat', r => (r[I.cat] || '').startsWith('airplane')], ['Helicopter', 'cat', r => r[I.cat] === 'helicopter'],
  ['Glider', 'cat', r => r[I.cat] === 'glider' || r[I.cat] === 'motorglider'], ['Balloon', 'cat', r => r[I.cat] === 'balloon'],
  ['Switzerland', 'cc', r => r[I.cc] === 'CH'], ['Germany', 'cc', r => r[I.cc] === 'DE'], ['Austria', 'cc', r => r[I.cc] === 'AT'],
  ['France', 'cc', r => r[I.cc] === 'FR'], ['UK', 'cc', r => r[I.cc] === 'GB'], ['USA', 'cc', r => r[I.cc] === 'US'],
]
const fold = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-‐]/g, '').toLowerCase()
const listState = { q: '', on: new Set<string>(), shown: 50 }
let hay: string[] = []
function renderList() {
  const v = document.getElementById('listview')!
  if (!v.dataset.built) {
    v.dataset.built = '1'
    v.innerHTML = `<div class="page"><div class="head"><h1 class="big">Cases</h1><a class="pill" href="#">${ic('map', 16)}Map</a></div>
      <label class="field">${ic('search')}<input id="q" type="search" placeholder="Aircraft, place or registration" aria-label="Search cases" autocomplete="off" enterkeyhint="search"><button class="circ hidden" id="qx" aria-label="Clear search" style="box-shadow:none">${ic('close', 18)}</button></label>
      <div class="chips" id="chips">${CHIPS.map(([n, g], k) => `${k && CHIPS[k - 1][1] !== g ? '<span class="sep"></span>' : ''}<button class="chip" data-c="${n}">${n}</button>`).join('')}</div>
      <div class="count"><span id="cnt"></span><span>Newest first</span></div><div id="items"></div></div>`
    const q = document.getElementById('q') as HTMLInputElement
    q.onkeydown = e => { if (e.key === 'Enter') q.blur() }
    q.oninput = () => { listState.q = q.value.trim().toLowerCase(); listState.shown = 50; document.getElementById('qx')!.classList.toggle('hidden', !q.value); fill() }
    document.getElementById('qx')!.onclick = () => { q.value = ''; q.dispatchEvent(new Event('input')); q.focus() }
    document.getElementById('chips')!.onclick = e => {
      const b = (e.target as HTMLElement).closest('button'); if (!b) return
      const c = b.dataset.c!; listState.on.has(c) ? listState.on.delete(c) : listState.on.add(c); b.classList.toggle('on'); listState.shown = 50; fill()
    }
  }
  fill()
}
function fill() {
  const terms = fold(listState.q).split(/\s+/).filter(Boolean)
  const groups: Record<string, ((r: Row) => boolean)[]> = {}
  for (const [n, g, f] of CHIPS) if (listState.on.has(n)) (groups[g] ||= []).push(f)
  const fs = Object.values(groups).map(gs => (r: Row) => gs.some(f => f(r)))
  const res: Row[] = []
  for (let k = 0; k < rows.length; k++) { const r = rows[k]; if (terms.every(t => hay[k].includes(t)) && fs.every(f => f(r))) res.push(r) }
  document.getElementById('cnt')!.innerHTML = `<b>${res.length.toLocaleString('en')}</b> cases`
  const items = document.getElementById('items')!
  if (!res.length) { items.innerHTML = '<div class="empty">No cases match. Try fewer words or remove a filter.</div>'; return }
  items.innerHTML = res.slice(0, listState.shown).map(r => `<a class="item" href="#case/${encodeURIComponent(r[I.id])}"><span class="yr">${esc((r[I.date] || '').slice(0, 4))}<span class="dot" style="background:${r[I.inj] === 3 ? '#FF4F00' : '#1E3A5F'};opacity:${r[I.inj] === 3 ? 1 : .6}"></span></span><span style="flex:1;display:flex;flex-direction:column;gap:4px"><span class="t">${esc(r[I.title])}</span><span class="sub">${esc(placeLine(r))}</span></span></a>`).join('')
    + (res.length > listState.shown ? `<button class="more" id="more">Show more</button>` : '')
  const m = document.getElementById('more'); if (m) m.onclick = () => { listState.shown += 100; fill() }
}

/* ---------- case ---------- */
const PH: Record<string, [number, string]> = { ground: [14, 'On the ground'], takeoff: [40, 'Takeoff'], climb: [88, 'Climb'], cruise: [155, 'Cruise'], maneuvering: [170, 'Maneuvering'], approach: [266, 'Approach'], landing: [318, 'Landing'] }
function profileY(x: number) { // rough height of the drawn profile at x
  if (x <= 14) return 112; if (x < 90) return 112 - (x - 14) / 76 * 66; if (x < 200) return 40; if (x < 330) return 40 + (x - 200) / 130 * 72; return 112
}
function profile(phase?: string) {
  if (!phase || !PH[phase]) return ''
  const [x, label] = PH[phase]; const y = profileY(x)
  const ticks = ['takeoff', 'climb', 'cruise', 'approach', 'landing'].filter(p => p !== phase).map(p => `<text x="${PH[p][0]}" y="138" text-anchor="middle" font-size="11" fill="#5F5F5F">${PH[p][1]}</text>`).join('')
  const fall = phase === 'cruise' || phase === 'maneuvering' || phase === 'climb' ? `<path d="M${x} ${y}L${x + 6} 112" stroke="#FF4F00" stroke-width="2.5" stroke-linecap="round"/><circle cx="${x + 6}" cy="112" r="5" fill="#FF4F00"/>` : `<circle cx="${x}" cy="${y}" r="6" fill="#FF4F00" stroke="#fff" stroke-width="2"/>`
  const anchor = x > 250 ? 'end' : x < 60 ? 'start' : 'middle'
  if (phase === 'maneuvering') { /* drawn in cruise area */ }
  return `<section><h2>Where in the flight</h2><svg viewBox="0 0 342 150" width="100%" role="img" aria-label="Flight profile, it happened during ${label.toLowerCase()}">
    <path d="M6 112H336" stroke="#111" stroke-width="1.5"/>
    <path d="M14 112C40 112 55 60 90 46S130 40 200 40C240 40 290 90 330 112" fill="none" stroke="#111" stroke-width="2" stroke-dasharray="3 5" opacity=".35"/>
    <path d="M14 112C40 112 55 60 90 46S130 40 200 40C240 40 290 90 330 112" fill="none" stroke="#111" stroke-width="2.5" pathLength="100" stroke-dasharray="${Math.round(x / 330 * 100)} 200"/>
    ${fall}<text x="${x}" y="22" text-anchor="${anchor}" font-size="12" font-weight="700" fill="#B83A00">${label}</text>${ticks}</svg></section>`
}
async function chunk(n: number) {
  if (!chunkCache.has(n)) chunkCache.set(n, await (await fetch(`${BASE}data/c/${String(n).padStart(2, '0')}.json`)).json())
  return chunkCache.get(n)!
}
let mini: maplibregl.Map | null = null
let caseToken = 0
async function renderCase(id: string) {
  const tok = ++caseToken
  const v = document.getElementById('caseview')!
  const r = byId.get(id)
  if (!r) { v.innerHTML = '<div class="loading">This case was not found.</div>'; return }
  v.innerHTML = '<div class="loading">Loading the case</div>'
  let c: any
  try { c = (await chunk(r[I.chunk]))[id] } catch { if (tok === caseToken) v.innerHTML = `<div class="loading">This case could not be loaded. Check your connection.<br><br><button class="more" id="retry">Try again</button></div>`; const b = document.getElementById('retry'); if (b) b.onclick = () => renderCase(id); return }
  if (tok !== caseToken) return
  const isSaved = saved.has(id)
  const inj: Record<string, string> = { fatal: 'Fatal', serious: 'Serious injuries', minor: 'Minor injuries', none: 'No injuries' }
  const cat = c.cat ? c.cat[0].toUpperCase() + c.cat.slice(1) : null
  const W: Record<string, string> = { VMC: 'Good visibility (VMC)', IMC: 'Instrument conditions (IMC)' }
  const facts: [string, string | number | null, boolean?][] = [['Aircraft', c.aircraft], ['Category', cat ? cat.replace('Airplane single engine', 'Single engine airplane').replace('Airplane multi engine', 'Multi engine airplane') : null], ['Registration', c.reg, true], ['Operation', c.op ? c.op.replace('_', ' ').replace(/^./, (s: string) => s.toUpperCase()) : null],
    ['Weather', W[c.weather] || null], ['Pilot age', c.age], ['Pilot flying hours', c.hours ? c.hours.toLocaleString('en') : null], ['Investigated by', c.auth?.[1]]]
  v.innerHTML = `<header class="bar" id="bar"><button class="circ" id="cb2" aria-label="Back">${ic('back')}</button><span>${esc(c.reg || fmtDate(c.date))}</span><button class="circ" id="sv2" aria-label="Save">${ic('save', 18, isSaved ? 'currentColor' : 'none')}</button></header><div class="hero"><div id="mini" aria-label="Map of the accident site"></div>
    <div class="btns"><button class="circ" id="cb" aria-label="Back">${ic('back')}</button><button class="pill" id="sv" aria-pressed="${isSaved}">${ic('save', 18, isSaved ? 'currentColor' : 'none')}${isSaved ? 'Saved' : 'Save'}</button></div>
    ${c.lat != null ? `<span class="coord">${c.lat.toFixed(4)} ${c.lat >= 0 ? 'N' : 'S'}  ${Math.abs(c.lng).toFixed(4)} ${c.lng >= 0 ? 'E' : 'W'} · ${c.exact ? 'site from report' : 'approximate'}</span>` : ''}</div>
  <article class="case"><div>
    <span class="reg">${c.reg ? `<span class="tag">${esc(c.reg)}</span>` : ''}<span class="rest">${esc(fmtDate(c.date))} · ${esc(placeLine(r))}</span></span>
    <h1>${esc(c.headline)}</h1>
    <span class="src">${esc(c.auth?.[0] || '')} final report${c.url ? ` · <a href="${esc(c.url)}" target="_blank" rel="noopener">read original</a>` : ''}</span></div>
    <div class="toll"><div><b style="${c.fat ? 'color:#B83A00' : ''}">${c.fat ? c.fat : c.injury === 'fatal' || c.fat == null ? '?' : 0}</b><span>killed</span></div><div><b style="font-size:24px;line-height:1.67">${esc(inj[c.injury] || 'Unknown')}</b><span>highest injury</span></div></div>
    <section><h2>What happened</h2>${(c.summary || '').split(/(?<=\.)\s+(?=[A-Z])/).reduce((a: string[], s: string, i: number) => { const k = Math.floor(i / 2); a[k] = (a[k] ? a[k] + ' ' : '') + s; return a }, []).map((p: string) => `<p>${esc(p)}</p>`).join('')}</section>
    ${profile(c.phase)}
    <section><h2>Facts</h2>${facts.filter(f => f[1] != null && f[1] !== '').map(f => `<div class="fact"><span>${f[0]}</span><span${f[2] ? ' class="mono"' : ''}>${esc(f[1])}</span></div>`).join('')}</section>
    ${c.pc ? `<section><h2>Official cause</h2><p class="serif">${esc(c.pc)}</p>${c.pc_note ? `<span class="note">${esc(c.pc_note)}</span>` : ''}</section>` : ''}
    ${c.lesson ? `<section class="lesson"><span class="k">What to take from it</span><p>${esc(c.lesson)}</p><span class="note">Our takeaway, based on the ${esc(c.auth?.[0] || '')} findings</span></section>` : ''}
    <span class="note">Map data © OpenStreetMap contributors, OpenFreeMap</span>
  </article>
  ${c.url ? `<div class="case" style="padding-top:0"><a class="cta" href="${esc(c.url)}" target="_blank" rel="noopener">Read the original report</a></div>` : ''}`
  v.scrollTop = 0
  const back = () => (inApp > 0 ? history.back() : (location.hash = 'list'))
  document.getElementById('cb')!.onclick = back; document.getElementById('cb2')!.onclick = back
  const toggleSave = () => {
    saved.has(id) ? saved.delete(id) : saved.add(id); store('wt-saved', [...saved]); const on = saved.has(id)
    const b = document.getElementById('sv')!; b.innerHTML = `${ic('save', 18, on ? 'currentColor' : 'none')}${on ? 'Saved' : 'Save'}`; b.setAttribute('aria-pressed', String(on))
    document.getElementById('sv2')!.innerHTML = ic('save', 18, on ? 'currentColor' : 'none')
  }
  document.getElementById('sv')!.onclick = toggleSave; document.getElementById('sv2')!.onclick = toggleSave
  v.onscroll = () => document.getElementById('bar')?.classList.toggle('on', v.scrollTop > 240)
  mini?.remove(); mini = null
  if (c.lat != null) {
    mini = new maplibregl.Map({ container: 'mini', style: STYLE(false), center: [c.lng, c.lat], zoom: c.exact ? 11 : 9, interactive: false, attributionControl: false })
    mini.on('style.load', () => {
      mini!.addSource('p', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [c.lng, c.lat] } } })
      mini!.addLayer({ id: 'r', type: 'circle', source: 'p', paint: { 'circle-radius': c.exact ? 16 : 40, 'circle-color': 'rgba(255,79,0,.12)', 'circle-stroke-width': 1.5, 'circle-stroke-color': '#111' } })
      mini!.addLayer({ id: 'd', type: 'circle', source: 'p', paint: { 'circle-radius': 6, 'circle-color': '#FF4F00', 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' } })
    })
  }
}

/* ---------- you, stories ---------- */
function renderYou() {
  const ids = [...saved].filter(i => byId.has(i))
  document.getElementById('youview')!.innerHTML = `<div class="page"><h1 class="big">You</h1><h2 style="font-family:var(--display);font-size:20px;margin:24px 0 8px">Saved</h2>
    ${ids.length ? ids.map(i => { const r = byId.get(i)!; return `<a class="item" href="#case/${encodeURIComponent(i)}"><span class="yr">${esc((r[I.date] || '').slice(0, 4))}</span><span style="flex:1"><span class="t">${esc(r[I.title])}</span><br><span class="sub">${esc(placeLine(r))}</span></span></a>` }).join('')
      : '<div class="empty">Nothing saved yet. Open a case and tap Save to keep it here.</div>'}
    <h2 style="font-family:var(--display);font-size:20px;margin:32px 0 8px">Sources</h2>
    <p class="sub">Cases come from the final reports of the NTSB (USA), SUST (Switzerland), BFU (Germany), SUB (Austria), AAIB (United Kingdom) and BEA (France), reused under each country's rules for public information. Summaries and takeaways are written by Wingtale. Map data © OpenStreetMap contributors, OpenFreeMap.</p></div>`
}
function renderStories() {
  document.getElementById('storiesview')!.innerHTML = `<div class="page"><h1 class="big">Stories</h1><p class="sub" style="margin-top:8px">The accidents that changed flying, chapter by chapter. The first stories are being written.</p></div>`
}

/* ---------- routing ---------- */
function route() {
  const h = decodeURIComponent(location.hash.slice(1))
  const view = h.startsWith('case/') ? 'case' : h === 'list' ? 'list' : h === 'you' ? 'you' : h === 'stories' ? 'stories' : 'map'
  for (const s of ['listview', 'caseview', 'youview', 'storiesview']) document.getElementById(s)!.classList.toggle('hidden', !s.startsWith(view))
  document.getElementById('mapview')!.classList.toggle('hidden', view !== 'map')
  document.body.classList.toggle('dark', dark && view === 'map')
  if (meta) meta.content = dark && view === 'map' ? '#0A0D12' : '#FFFFFF'
  document.querySelector('nav.tabs')!.classList.toggle('hidden', view === 'case')
  document.querySelectorAll('nav.tabs a').forEach(a => a.classList.toggle('on', (a as HTMLElement).dataset.t === (view === 'list' ? 'map' : view)))
  if (!rows.length) { if (view === 'list' || view === 'case') document.getElementById(view + 'view')!.innerHTML = '<div class="loading">Loading cases</div>'; return }
  if (view === 'list') renderList()
  if (view === 'case') renderCase(h.slice(5))
  if (view === 'you') renderYou()
  if (view === 'stories') renderStories()
  if (view === 'map') map.resize()
}
let inApp = 0
window.addEventListener('hashchange', () => { inApp++; route() })
const meta = document.querySelector('meta[name=theme-color]') as HTMLMetaElement
document.addEventListener('focusin', e => { if ((e.target as HTMLElement).matches('input')) document.body.classList.add('typing') })
document.addEventListener('focusout', () => document.body.classList.remove('typing'))

setMode(dark, false)
function loadIndex() {
document.getElementById('lgCount')!.textContent = '· loading cases'
fetch(`${BASE}data/index.json`).then(r => { if (!r.ok) throw new Error(); return r.json() }).then(d => {
  rows = d.rows; countries = d.countries
  rows.forEach(r => byId.set(r[I.id], r))
  hay = rows.map(r => fold([r[I.title], r[I.place], r[I.ac], r[I.reg], countries[r[I.cc] || ''], r[I.date]?.slice(0, 4)].join(' ')))
  document.getElementById('lgCount')!.textContent = `· ${rows.length.toLocaleString('en')} cases`
  if (map.isStyleLoaded()) decorate()
  if (dark && !location.hash) map.jumpTo({ center: [-45, 38], zoom: innerWidth < 500 ? 0.45 : 1.2 })
  route()
}).catch(() => {
  document.getElementById('lgCount')!.textContent = '· could not load cases'
  for (const id of ['listview', 'caseview']) document.getElementById(id)!.innerHTML = '<div class="loading">The cases could not be loaded. Check your connection.<br><br><button class="more" onclick="location.reload()">Try again</button></div>'
})
}
loadIndex()
route()
