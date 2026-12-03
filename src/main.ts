import '@fontsource/inter-tight/latin-600.css'
import '@fontsource/inter-tight/latin-ext-600.css'
import '@fontsource/inter-tight/latin-700.css'
import '@fontsource/inter-tight/latin-ext-700.css'
import '@fontsource/inter-tight/latin-800.css'
import '@fontsource/inter-tight/latin-ext-800.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-ext-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-ext-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-ext-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/inter/latin-ext-700.css'
import '@fontsource/jetbrains-mono/latin-500.css'
import '@fontsource/jetbrains-mono/latin-ext-500.css'
import '@fontsource/jetbrains-mono/latin-600.css'
import '@fontsource/jetbrains-mono/latin-ext-600.css'
import '@fontsource/source-serif-4/latin-400.css'
import '@fontsource/source-serif-4/latin-ext-400.css'
import '@fontsource/source-serif-4/latin-600.css'
import '@fontsource/source-serif-4/latin-ext-600.css'
import * as maplibregl from 'maplibre-gl'
import { App } from '@capacitor/app'
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core'
import { Haptics, ImpactStyle } from '@capacitor/haptics'
import { Purchases } from '@revenuecat/purchases-capacitor'
import { InAppReview } from '@capacitor-community/in-app-review'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
maplibregl.setWorkerUrl(workerUrl)
import 'maplibre-gl/dist/maplibre-gl.css'
import './style.css'

type Row = any[]
const I = { id: 0, lat: 1, lng: 2, date: 3, inj: 4, fat: 5, title: 6, place: 7, cc: 8, ac: 9, reg: 10, cat: 11, chunk: 12, sec: 13, nr: 14, kw: 15, fn: 16, img: 17, lens: 18, ph: 19, long: 20, tp: 21 }
const BASE = import.meta.env.BASE_URL
const esc = (s: unknown) => String(s ?? '').replace(/\s*—\s*/g, ', ').replace(/–/g, '-').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
const PLAY = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>'
const PAUSE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>'
const ICON = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
  stories: '<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5z"/><path d="M12 6v13"/>',
  you: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  back: '<path d="M15 6l-6 6 6 6"/>', save: '<path d="M6 4h12v17l-6-4-6 4z"/>', chev: '<path d="M9 6l6 6-6 6"/>',
  close: '<path d="M7 7l10 10M17 7L7 17"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  locate: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  stats: '<path d="M6 20v-7M12 20V4M18 20v-10"/>', dice: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/>', plus: '<path d="M12 5v14M5 12h14"/>',
}
const ic = (n: keyof typeof ICON, size = 20, fill = 'none') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none">${ICON[n]}</svg>`

let rows: Row[] = []
let loadFailed = false
let countries: Record<string, string> = {}
const chunkCache = new Map<number, Record<string, any>>()
// Users updating from the old German Pilot Casebook app still have its data in storage
const oldUser = (() => { try {
  if (localStorage.getItem('wt-seen')) return false
  let old = false
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && !k.startsWith('wt-')) old = true }
  localStorage.setItem('wt-seen', '1'); return old
} catch { return false } })()
const saved = new Set<string>(load('wt-saved', []))
let dark = load<string>('wt-theme', 'light') === 'dark'
let globe = load('wt-globe', false)
const buzz = (strong = false) => { if (!load('wt-haptic', true) || !Capacitor.isNativePlatform()) return; Haptics.impact({ style: strong ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {}) }
function load<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch { return d } }
function store(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* private mode */ } }

const app = document.getElementById('app')!
app.innerHTML = `
<div id="mapview"><div id="map" role="application" aria-label="Map of aviation accidents"></div>
  <div class="topbar">
    <div class="row nowrap"><label class="search" id="msearch">${ic('search')}<input id="mq" type="search" placeholder="Search flight, aircraft, place" aria-label="Search cases" autocomplete="off" enterkeyhint="search"><button class="mqx hidden" id="mqx" type="button" aria-label="Clear search">${ic('close', 18)}</button></label><button class="fbtn" data-filter aria-label="Filter">${ic('filter')}<span class="badge hidden"></span></button></div>
    <div class="mres hidden" id="mres"></div>
    <div class="legend-row" id="legend" role="group" aria-label="Colour by what went wrong"></div>
    <div class="cset hidden" id="cset" role="status"></div>
    <span class="count hidden" id="lgCount"></span>
  </div>
  <div class="side"><div class="mseg" role="group" aria-label="Map view"><button id="m2d" aria-label="Flat map" aria-pressed="false">2D</button><button id="m3d" aria-label="Globe" aria-pressed="false">3D</button></div><button class="fbtn" id="bloc" aria-label="Show cases near me">${ic('locate')}</button><button class="fbtn" id="brand" aria-label="Show a random case">${ic('dice')}</button><button class="fbtn hidden" id="btime" aria-label="Show accidents over time">Years</button></div>
  <div class="timebar hidden" id="timebar"><button class="circ" id="tplay" aria-label="Play">${PLAY}</button><input type="range" id="trange" min="1990" max="2026" step="1" value="2026" aria-label="Year"><span id="tyear">2026</span><button class="circ" id="tclose" aria-label="Close timeline">${ic('close', 18)}</button></div>
  <a class="peek hidden" id="peek"></a>
  <div class="hint hidden" id="hint" role="status"></div>
  <button class="osmi" id="osmi" aria-label="Map credits">i</button><a class="osm hidden" id="osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors, OpenFreeMap</a>
</div>
<div class="screen hidden" id="listview"></div>
<div class="sheet hidden" id="sheet" role="dialog" aria-label="Filter cases"></div>
<div class="screen hidden" id="caseview"></div>
<div class="screen hidden" id="youview"></div>
<div class="screen hidden" id="storiesview"></div>
<div class="screen hidden" id="statsview"></div>
<nav class="tabs" aria-label="Main"><a href="#" data-t="map">${ic('map')}Map</a><a href="#stories" data-t="stories">${ic('stories')}Stories</a><a href="#stats" data-t="stats">${ic('stats')}Stats</a><a href="#you" data-t="you">${ic('you')}You</a></nav>`

/* ---------- map ---------- */
const STYLE = (d: boolean) => `https://tiles.openfreemap.org/styles/${d ? 'dark' : 'positron'}`
const map = new maplibregl.Map({ container: 'map', style: STYLE(dark), center: globe ? [0, 30] : [8.2, 46.8], zoom: globe ? Math.max(0.9, Math.log2(Math.min(innerWidth, innerHeight) / 512) + 1.3) : 4.2, attributionControl: false })

let selected: string | null = null

function geo() {
  return { type: 'FeatureCollection', features: rows.map((r, i) => [r, i] as const).filter(([r]) => r[I.lat] != null && pass(r)).map(([r, i]) => ({ type: 'Feature', properties: { i, c: r[I.sec] === 'c' ? 1 : 0, nr: r[I.nr] || 0, y: +(r[I.date] || '0').slice(0, 4), l: r[I.lens] || 0 }, geometry: { type: 'Point', coordinates: [r[I.lng], r[I.lat]] } })) }
}
function refreshMap() { (map.getSource('cases') as maplibregl.GeoJSONSource | undefined)?.setData(geo() as any) }
function decorate() {
  if (globe) map.setProjection({ type: 'globe' }); else map.setProjection({ type: 'mercator' })
  for (const l of map.getStyle().layers) {
    if (!dark && l.type === 'background') map.setPaintProperty(l.id, 'background-color', '#F7F3EA')
    if (!dark && /water/.test(l.id) && l.type === 'fill') map.setPaintProperty(l.id, 'fill-color', '#E3E1D8')
  }
  if (!rows.length || map.getLayer('pins')) return
  if (!map.getSource('cases')) map.addSource('cases', { type: 'geojson', data: geo() as any })
  map.addLayer({ id: 'pins', type: 'circle', source: 'cases', paint: {
    'circle-color': ['case', ['==', ['get', 'nr'], 1], 'rgba(0,0,0,0)', (['match', ['get', 'l'], ...LCOL.flatMap((c, i) => i ? [i, c] : []), '#8A93A3'] as any)], 'circle-opacity': ['case', ['==', ['get', 'c'], 1], 0.95, dark ? 0.55 : 0.6],
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, ['case', ['==', ['get', 'c'], 1], 2.6, 1.2], 3, ['case', ['==', ['get', 'c'], 1], 3.6, 1.8], 6, ['case', ['==', ['get', 'c'], 1], 6, 3.5], 9, ['case', ['==', ['get', 'c'], 1], 8, 5.5], 13, 9],
    'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 5, ['case', ['==', ['get', 'nr'], 1], 1.6, 0], 8, ['case', ['==', ['get', 'nr'], 1], 1.6, 1]], 'circle-stroke-color': ['case', ['==', ['get', 'nr'], 1], dark ? '#C9D0DB' : '#5F5F5F', dark ? '#0A0D12' : '#FFFFFF'] } })
  map.addSource('sel', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
  map.addLayer({ id: 'sel-ring', type: 'circle', source: 'sel', paint: { 'circle-radius': 14, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-width': 2, 'circle-stroke-color': dark ? '#FFFFFF' : '#111111' } })
  map.addLayer({ id: 'sel-dot', type: 'circle', source: 'sel', paint: { 'circle-radius': 6, 'circle-color': '#FF4F00', 'circle-stroke-width': 2, 'circle-stroke-color': '#FFFFFF' } })
  if (selected) select(selected, false)
  if (tYear) applyTime()
}
let styleOk = false
const FALLBACK = (d: boolean) => ({ version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': d ? '#141820' : '#F7F3EA' } }] }) as any
map.on('style.load', () => { styleOk = true; decorate() })
map.on('styleimagemissing', e => { if (!map.hasImage(e.id)) map.addImage(e.id, { width: 1, height: 1, data: new Uint8Array(4) }) })
map.on('error', e => { if (!styleOk && !(map as any)._wtFallback) { (map as any)._wtFallback = true; map.setStyle(FALLBACK(dark)); hint('The map needs internet. Cases, search and stories work offline.', 7000) } else if (!styleOk) console.warn(e) })
map.on('idle', () => { if (rows.length && !map.getLayer('pins')) decorate() })
addEventListener('online', () => { if ((map as any)._wtFallback) setTheme(dark) })
map.on('click', e => {
  document.getElementById('hint')!.classList.add('hidden')
  closeMres(); (document.getElementById('mq') as HTMLInputElement).blur()
  if (!map.getLayer('pins')) return
  const p = e.point, R = 20
  const box: [maplibregl.PointLike, maplibregl.PointLike] = [[p.x - R, p.y - R], [p.x + R, p.y + R]]
  const hits = map.queryRenderedFeatures(box, { layers: ['pins'] }).map(f => { const q = map.project((f.geometry as any).coordinates); return { i: f.properties!.i as number, d: (q.x - p.x) ** 2 + (q.y - p.y) ** 2 } })
  const uniq = [...new Map(hits.sort((x, y) => x.d - y.d).map(h => [h.i, h])).values()]
  if (!uniq.length) { selected = null; peek(null); return }
  if (uniq.length === 1) { select(rows[uniq[0].i][I.id], false); const lim = innerHeight - 380; if (p.y > lim) map.panBy([0, p.y - lim], { duration: 300 }); return }
  pickMany(uniq.map(h => rows[h.i]), e.lngLat)
})

function setTheme(d: boolean) {
  dark = d; store('wt-theme', d ? 'dark' : 'light')
  document.body.classList.toggle('dark', d)
  if (meta) meta.content = d ? '#0E1116' : '#FFFFFF'
  styleOk = false; (map as any)._wtFallback = false; map.setStyle(STYLE(d))
}
function setGlobe(g: boolean) {
  globe = g; store('wt-globe', g)
  syncDim()
  if (map.isStyleLoaded()) map.setProjection({ type: g ? 'globe' : 'mercator' })
  if (g) map.easeTo({ zoom: Math.min(map.getZoom(), 2.2) }); else if (map.getZoom() < 3) map.jumpTo({ center: [8.2, 46.8], zoom: 4.2 })
}
document.getElementById('brand')!.onclick = () => {
  const pool = rows.filter(r => r[I.lat] != null && !r[I.nr] && pass(r)), best = pool.filter(r => r[I.img] || r[I.long])
  const from = best.length >= 20 ? best : pool
  if (!from.length) { hint('No case matches the current filter.'); return }
  const r = from[Math.floor(Math.random() * from.length)]
  closeMres(); select(r[I.id], false)
  map.flyTo({ center: [r[I.lng], r[I.lat]], zoom: Math.max(5.5, Math.min(map.getZoom(), 8)), offset: [0, -90], duration: 1400, essential: true })
}
function syncDim() { const a = document.getElementById('m2d')!, b = document.getElementById('m3d')!; a.classList.toggle('on', !globe); b.classList.toggle('on', globe); a.setAttribute('aria-pressed', String(!globe)); b.setAttribute('aria-pressed', String(globe)) }
document.getElementById('m2d')!.onclick = () => { if (globe) { buzz(); setGlobe(false) } }
document.getElementById('m3d')!.onclick = () => { if (!globe) { buzz(); setGlobe(true) } }
syncDim()
document.getElementById('bloc')!.onclick = () => {
  const b = document.getElementById('bloc')!
  if (!navigator.geolocation) { hint('This device does not share its location.'); return }
  b.classList.add('busy')
  navigator.geolocation.getCurrentPosition(p => {
    b.classList.remove('busy')
    if (globe) setGlobe(false)
    if (filt.sec.size === 1 && filt.sec.has('c')) { setSec([]); hint('Showing all flights near you, light aircraft included') }
    map.jumpTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 8 })
  }, err => { b.classList.remove('busy'); hint(err.code === 1 ? 'Location is off. Allow it in your device settings.' : 'Your location could not be found. Check that location is switched on, then try again.') }, { enableHighAccuracy: false, maximumAge: 3600000, timeout: 20000 })
}
function welcomeBack() {
  const sh = document.getElementById('sheet')!
  sh.innerHTML = `<div class="sheet-in" lang="de"><div class="head"><h2>Schön, dass du noch da bist</h2><button class="x" id="wbx" aria-label="Schliessen">${ic('close')}</button></div>
    <div class="welcome">
      <p>Pilot Casebook heisst jetzt Wingtale. Wir haben die App komplett neu gebaut.</p>
      <p>Auf der Weltkarte findest du jetzt über ${(Math.floor(rows.length / 1000) * 1000).toLocaleString('de-CH')} Unfälle. Viele haben ein Foto, die grossen Fälle zusätzlich eine ausführliche Geschichte mit Zeitablauf.</p>
      <p>Alle Fälle aus der Schweiz, Deutschland und Österreich sind weiterhin drin. Die Texte sind neu auf Englisch, damit Piloten auf der ganzen Welt mitlesen können.</p>
      <p>Fehlt dir etwas oder stimmt ein Fall nicht? Unter jedem Fall gibt es den Knopf „Report a problem“. Wir lesen jede Nachricht.</p>
    </div>
    <div class="sheet-foot"><button class="cta" id="wbgo">Los geht’s</button></div></div>`
  sh.classList.remove('hidden')
  document.getElementById('wbx')!.onclick = closeSheet
  document.getElementById('wbgo')!.onclick = () => { closeSheet(); setTimeout(() => hint('Tap a dot to read what happened.', 8000), 600) }
  sh.onclick = e => { if (e.target === sh) closeSheet() }
}
function hint(t: string, ms = 4000) { const h = document.getElementById('hint')!; h.textContent = t; h.classList.remove('hidden'); h.onclick = () => h.classList.add('hidden'); clearTimeout((h as any)._t); (h as any)._t = setTimeout(() => h.classList.add('hidden'), ms) }

const byId = new Map<string, Row>()
function select(id: string, fly = true) {
  const r = byId.get(id); if (!r) return
  selected = id; buzz(); pulse()
  const src = map.getSource('sel') as maplibregl.GeoJSONSource | undefined
  if (r[I.lat] != null) {
    src?.setData({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [r[I.lng]!, r[I.lat]!] } }] })
    if (fly) map.easeTo({ center: [r[I.lng]!, r[I.lat]!], zoom: Math.max(map.getZoom(), 7), offset: [0, -100], duration: 600 })
  }
  peek(r)
}
function pickMany(list: Row[], at?: maplibregl.LngLat) {
  const p = document.getElementById('peek') as HTMLAnchorElement
  const n = list.length; list = list.slice(0, 40)
  p.removeAttribute('href')
  p.innerHTML = `<span class="meta"><b>${n > 40 ? `40 of ${n} cases` : `${n} cases here`}</b>${at && map.getZoom() < 11 ? '<button class="zin" id="zin">Zoom in</button>' : ''}<button class="x" aria-label="Close">${ic('close', 18)}</button></span><div class="many">${list.map(r => `<a href="#case/${encodeURIComponent(r[I.id])}"><span class="mono">${esc((r[I.date] || '').slice(0, 4))}</span><span><b>${esc(r[I.title])}</b><br><span class="sub">${esc(placeLine(r))}${r[I.fat] ? ` · ${r[I.fat]} killed` : ''}</span></span></a>`).join('')}</div>`
  p.classList.remove('hidden'); wirePeek()
  const z = document.getElementById('zin'); if (z && at) z.onclick = e => { e.stopPropagation(); peek(null); map.easeTo({ center: at, zoom: Math.min(map.getZoom() + 3, 12) }) }
}
function wirePeek() { const x = document.querySelector('#peek .x') as HTMLElement | null; if (x) x.onclick = e => { e.preventDefault(); e.stopPropagation(); selected = null; peek(null) } }
function peek(r: Row | null) {
  const p = document.getElementById('peek') as HTMLAnchorElement
  if (!r) { p.classList.add('hidden'); (map.getSource('sel') as any)?.setData({ type: 'FeatureCollection', features: [] }); return }
  p.href = '#case/' + encodeURIComponent(r[I.id])
  const th = r[I.img] ? `${BASE}img/${encodeURIComponent(r[I.id])}_t.jpg` : r[I.tp] ? `${BASE}img/t/${r[I.tp]}_t.jpg` : ''
  p.innerHTML = `<span class="meta">${r[I.lens] ? `<span class="ltag"><i style="background:${LCOL[r[I.lens]]}"></i>${LENSES[r[I.lens] - 1][1]}</span>` : r[I.nr] ? '<span class="ltag"><i class="ring"></i>No public report</span>' : '<span class="ltag"></span>'}<span class="sub">${esc(fmtDate(r[I.date]))}</span><button class="x" aria-label="Close">${ic('close', 18)}</button></span>
    <span class="pbody"><span class="ptxt"><h3>${esc(r[I.title])}</h3><span class="sub">${esc(placeLine(r))}${r[I.fat] ? ` · <span class="killed">${r[I.fat]} killed</span>` : ''}</span></span>${th ? `<img class="pthumb" src="${th}" alt="" decoding="async">` : ''}</span>
    <span class="pfoot"><span class="preg">${esc(r[I.reg] || '')}</span><span class="readbtn">Read ${ic('back', 16)}</span></span>`
  p.classList.remove('hidden'); wirePeek()
}
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
function fmtDate(d: string | null) { if (!d) return ''; const [y, m, dd] = d.split('-'); return m && dd ? `${+dd} ${MON[+m - 1]} ${y}` : y }
const RN = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }) } catch { return null } })()
const CFIX: Record<string, string> = { CD: 'DR Congo', CG: 'Congo', KP: 'North Korea', KR: 'South Korea', MM: 'Myanmar', CI: 'Ivory Coast', MK: 'North Macedonia', PS: 'Palestine', TW: 'Taiwan', HK: 'Hong Kong', MO: 'Macau' }
const cname = (cc?: string) => CFIX[cc || ''] || countries[cc || ''] || (cc && RN ? (() => { try { return RN.of(cc) || '' } catch { return '' } })() : '')
function placeLine(r: Row) {
  const c = cname(r[I.cc]); const pl = (r[I.place] || '').trim()
  if (!c) return pl
  if (!pl) return c
  if (/atlantic|pacific|ocean|\bsea\b|channel|\boff\b|waypoint/i.test(pl)) return pl
  const lp = pl.toLowerCase()
  const CAL: Record<string, string[]> = { 'United States': ['united states', 'usa', 'u.s.'], 'United Kingdom': ['united kingdom', 'england', 'scotland', 'wales', 'northern ireland', ', uk'], Iran: ['iran'], Russia: ['russia', 'soviet union', 'ussr'], 'DR Congo': ['congo', 'zaire'] }
  if ((CAL[c] || []).some(a => lp.includes(a))) return pl
  return lp.includes(c.toLowerCase()) || (/congo|korea|ivory|côte|macedonia|burma|myanmar/i.test(lp) && /congo|korea|ivory|macedonia|myanmar/i.test(c)) ? pl : `${pl}, ${c}`
}

/* ---------- list ---------- */
type Opt = [string, string, (r: Row) => boolean]
const LCOL = ['#8A93A3', '#5AA9E6', '#B08968', '#FF4F00', '#9B8CFF', '#F2C94C', '#FF6B9A', '#3CCB8F', '#2DD4D4']
const LENSES: [number, string, string][] = [
  [1, 'Weather', 'Cloud, wind, ice and poor visibility'], [2, 'Terrain', 'A working aircraft flown into the ground, called CFIT'],
  [3, 'Loss of control', 'Stalls, spins and spatial disorientation'], [4, 'Technical failure', 'Engines, systems, structure and maintenance'],
  [5, 'Fuel', 'Tanks run dry, the wrong tank selected or bad fuel'], [6, 'Collisions', 'Mid-air collisions and hitting obstacles'],
  [7, 'Takeoff and landing', 'Runway excursions, hard landings and rejected takeoffs'], [8, 'Decisions', 'Judgement, impairment and navigation']]
const GROUPS: { key: string; label: string; opts: Opt[] }[] = [
  { key: 'mine', label: 'Yours', opts: [['s', 'Saved cases', r => saved.has(r[I.id])]] },
  { key: 'rep', label: 'Report', opts: [['y', 'With official report', r => !r[I.nr]], ['n', 'No public report', r => !!r[I.nr]]] },
  { key: 'sec', label: 'Flying', opts: [['c', 'Airlines and charter', r => r[I.sec] === 'c'], ['g', 'General aviation', r => r[I.sec] === 'g'], ['o', 'Commercial helicopters, aerial work and other', r => r[I.sec] === 'o']] },
  { key: 'lens', label: 'What went wrong', opts: [...LENSES.map(([id, l]) => [String(id), l, (r: Row) => r[I.lens] === id] as Opt), ['0', 'Other or unknown', (r: Row) => !r[I.lens]] as Opt] },
  { key: 'out', label: 'Outcome', opts: [['f', 'Fatal', r => r[I.inj] === 3], ['n', 'No deaths', r => r[I.inj] >= 0 && r[I.inj] !== 3]] },
  { key: 'cat', label: 'Aircraft', opts: [['a', 'Airplane', r => (r[I.cat] || '').startsWith('airplane')], ['h', 'Helicopter', r => r[I.cat] === 'helicopter'],
    ['g', 'Glider', r => r[I.cat] === 'glider' || r[I.cat] === 'motorglider'], ['u', 'Ultralight', r => ['ultralight', 'gyrocopter', 'light sport / weight shift'].includes(r[I.cat])], ['b', 'Balloon', r => r[I.cat] === 'balloon'], ['x', 'Other', r => !/^(airplane|helicopter|glider|motorglider|ultralight|gyrocopter|light sport|balloon)/.test(r[I.cat] || '')]] },
  { key: 'dead', label: 'People killed', opts: [['1', '1 to 9', r => r[I.fat] >= 1 && r[I.fat] < 10], ['10', '10 to 99', r => r[I.fat] >= 10 && r[I.fat] < 100], ['100', '100 or more', r => r[I.fat] >= 100]] },
]
const filt: Record<string, Set<string>> = Object.fromEntries(GROUPS.map(g => [g.key, new Set<string>(load<string[]>('wt-f-' + g.key, g.key === 'sec' ? ['c'] : []))]))
const yRange: [number, number] = load<[number, number]>('wt-f-years', [0, 0])
const yOn = () => yRange[0] > 1990 || (yRange[1] > 0 && yRange[1] < YMAX)
const yPass = (r: Row) => { if (!yOn()) return true; const y = +(r[I.date] || '0').slice(0, 4); return y >= (yRange[0] || 1990) && y <= (yRange[1] || YMAX) }
function passExcept(r: Row, skip: string) {
  if (custom) return custom.ids.has(r[I.id])
  if (!yPass(r)) return false
  for (const g of GROUPS) { if (g.key === skip) continue; const on = filt[g.key]; if (on.size && !g.opts.some(([k, , f]) => on.has(k) && f(r))) return false }
  return true
}
function pass(r: Row) {
  if (custom) return custom.ids.has(r[I.id])
  if (!yPass(r)) return false
  for (const g of GROUPS) { const on = filt[g.key]; if (on.size && !g.opts.some(([k, , f]) => on.has(k) && f(r))) return false }
  return true
}
const nActive = () => GROUPS.reduce((n, g) => n + (g.key === 'sec' || g.key === 'lens' ? 0 : filt[g.key].size), 0) + (filt.lens.size ? 1 : 0) + (yOn() ? 1 : 0)
function syncSeg() {
  const air = filt.sec.size === 1 && filt.sec.has('c')
  document.getElementById('tAir')?.classList.toggle('on', air); document.getElementById('tAll')?.classList.toggle('on', !filt.sec.size)
}
function setSec(v: string[]) { clearCustom(false); filt.sec = new Set(v); store('wt-f-sec', v); refreshMap(); syncBadges(); if (selected && byId.get(selected) && !pass(byId.get(selected)!)) { selected = null; peek(null) } if (document.getElementById('items')) fill() }
function drawLegend() {
  const el = document.getElementById('legend'); if (!el) return
  const on = filt.lens
  el.innerHTML = [...LENSES, [0, 'Other', ''] as [number, string, string]].map(([id, l]) => `<button class="lchip${on.size && !on.has(String(id)) ? ' off' : ''}${on.has(String(id)) ? ' on' : ''}" data-l="${id}" aria-pressed="${on.has(String(id))}"><i style="background:${LCOL[id]}"></i>${l}</button>`).join('')
    + (on.size ? '<button class="lchip clear" data-l="x">Show all</button>' : '') + '<span class="lchip nrkey" aria-hidden="true"><i></i>No public report</span>'
  el.querySelectorAll<HTMLButtonElement>('[data-l]').forEach(b => b.onclick = () => {
    const k = b.dataset.l!
    if (k === 'x') on.clear(); else if (on.has(k)) on.delete(k); else on.add(k)
    store('wt-f-lens', [...on]); refreshMap(); syncBadges()
    if (selected && byId.get(selected) && !pass(byId.get(selected)!)) { selected = null; peek(null) }
  })
}
function syncBadges() {
  syncSeg(); drawLegend()
  const n = nActive()
  document.querySelectorAll('[data-filter] .badge').forEach(b => { b.textContent = String(n); b.classList.toggle('hidden', !n) })
  const air = filt.sec.size === 1 && filt.sec.has('c')
  const mqi = document.getElementById('mq') as HTMLInputElement | null
  if (mqi && rows.length) { const nn = rows.filter(pass).length, n = nn.toLocaleString('en'), what = custom ? (nn === 1 ? 'case' : 'cases') : air ? 'airline accidents' : 'accidents'; mqBase = innerWidth < 390 ? `${n} ${what}` : `Search ${n} ${what}`; if (!exOn) mqi.placeholder = mqBase }
  document.getElementById('lgCount')!.classList.toggle('hidden', !tYear)
  if (tYear) applyTime()
}
function openSheet() {
  const sh = document.getElementById('sheet')!
  clearCustom(false)
  const draw = () => {
    const old = sh.querySelector<HTMLElement>('.sheet-in'), keep = old ? old.scrollTop : -1
    const n = rows.filter(pass).length
    sh.innerHTML = `<div class="sheet-in"><div class="head"><h2>Filter</h2><button class="x" id="shx" aria-label="Close">${ic('close')}</button></div>
      <section><h3>Flights</h3><div class="seg light" role="group" aria-label="Flights"><button class="${filt.sec.size === 1 && filt.sec.has('c') ? 'on' : ''}" id="fAir">Airlines only</button><button class="${!filt.sec.size ? 'on' : ''}" id="fAll">All flights</button></div><span class="note" style="display:block;margin-top:8px">All flights adds light aircraft, gliders and helicopters</span></section>
      <section><h3>Years</h3><div class="yrng"><b id="yrlbl">${yRange[0] || 1990} to ${yRange[1] || YMAX}</b>
        <label><span>From</span><input type="range" id="yrA" min="1990" max="${YMAX}" step="1" value="${yRange[0] || 1990}" aria-label="From year"></label>
        <label><span>To</span><input type="range" id="yrB" min="1990" max="${YMAX}" step="1" value="${yRange[1] || YMAX}" aria-label="To year"></label></div></section>
      ${GROUPS.filter(g => g.key !== 'sec').map(g => `<section><h3>${g.label}</h3><div class="wrap">${g.opts.map(([k, l]) => `<button class="chip${filt[g.key].has(k) ? ' on' : ''}" data-g="${g.key}" data-k="${k}" aria-pressed="${filt[g.key].has(k)}">${l}</button>`).join('')}</div></section>`).join('')}
      <div class="sheet-foot"><button class="more" id="shr">Reset</button><button class="cta" id="sho">Show ${n.toLocaleString('en')} cases</button></div></div>`
    if (keep >= 0) { const si = sh.querySelector<HTMLElement>('.sheet-in')!; si.style.animation = 'none'; si.scrollTop = keep }
    sh.querySelectorAll<HTMLButtonElement>('[data-g]').forEach(b => b.onclick = () => {
      const set = filt[b.dataset.g!]; set.has(b.dataset.k!) ? set.delete(b.dataset.k!) : set.add(b.dataset.k!); store('wt-f-' + b.dataset.g, [...set]); draw()
    })
    document.getElementById('shr')!.onclick = () => { GROUPS.forEach(g => { if (g.key === 'sec') return; filt[g.key].clear(); store('wt-f-' + g.key, []) }); yRange[0] = yRange[1] = 0; store('wt-f-years', yRange); draw() }
    { const A = document.getElementById('yrA') as HTMLInputElement, B = document.getElementById('yrB') as HTMLInputElement
      const live = (moved: HTMLInputElement) => { if (+A.value > +B.value) { if (moved === A) B.value = A.value; else A.value = B.value } yRange[0] = +A.value; yRange[1] = +B.value; document.getElementById('yrlbl')!.textContent = `${A.value} to ${B.value}`; document.getElementById('sho')!.textContent = `Show ${rows.filter(pass).length.toLocaleString('en')} cases` }
      A.oninput = () => live(A); B.oninput = () => live(B); A.onchange = B.onchange = () => store('wt-f-years', yRange) }
    document.getElementById('sho')!.onclick = closeSheet
    document.getElementById('shx')!.onclick = closeSheet
    document.getElementById('fAir')!.onclick = () => { filt.sec = new Set(['c']); store('wt-f-sec', ['c']); draw() }
    document.getElementById('fAll')!.onclick = () => { filt.sec = new Set(); store('wt-f-sec', []); draw() }
  }
  sh.innerHTML = ''; draw(); sh.classList.remove('hidden')
  sh.onclick = e => { if (e.target === sh) closeSheet() }
}
function closeSheet() {
  pwToken++
  document.getElementById('sheet')!.classList.add('hidden')
  refreshMap(); syncBadges(); listState.shown = 50; if (document.getElementById('items')) fill()
  if (selected && !pass(byId.get(selected)!)) { selected = null; peek(null) }
}
document.addEventListener('click', e => { if ((e.target as HTMLElement).closest('[data-filter]')) openSheet() })

const fold = (t: string) => t.replace(/ß/g, 'ss').replace(/ue/gi, 'u').replace(/oe/gi, 'o').replace(/ae/gi, 'a').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[-‐]/g, '').toLowerCase()
const listState = { q: '', shown: 50 }
let hay: string[] = [], top: string[] = [], kwh: string[] = []
function renderList() {
  const v = document.getElementById('listview')!
  if (!v.dataset.built) {
    v.dataset.built = '1'
    v.innerHTML = `<div class="page ed"><div class="e-top"><b><button class="e-backb" id="lsback" aria-label="Back to the map">${ic('back', 18)}</button>Cases</b><span id="lsmode"></span></div>
      <div class="e-find"><label>${ic('search', 18)}<input id="q" type="search" placeholder="Flight, aircraft or place" aria-label="Search cases" autocomplete="off" enterkeyhint="search"></label><button class="qx hidden" id="qx" aria-label="Clear search">${ic('close', 16)}</button><button class="fl" data-filter>${ic('filter', 16)}Filter<span class="badge hidden"></span></button></div>
      <div id="otd"></div><div class="e-grp"><b id="cnt"></b><span id="sortlbl">Newest first</span></div><div id="items"></div></div>`
    document.getElementById('lsback')!.onclick = () => { location.hash = '' }
    const q = document.getElementById('q') as HTMLInputElement
    q.onkeydown = e => { if (e.key === 'Enter') q.blur() }
    q.oninput = () => { listState.q = q.value.trim(); listState.shown = 50; document.getElementById('qx')!.classList.toggle('hidden', !q.value); fill() }
    document.getElementById('qx')!.onclick = () => { q.value = ''; q.dispatchEvent(new Event('input')); q.focus() }
    syncBadges()
  }
  const qi = document.getElementById('q') as HTMLInputElement; if (qi.value.trim() !== listState.q) { qi.value = listState.q; document.getElementById('qx')!.classList.toggle('hidden', !qi.value) }
  fill()
}
function searchRows(q: string, useFilter: boolean) {
  const terms = fold(q).replace(/[^a-z0-9]+/g, ' ').split(' ').filter(Boolean).map(t => ' ' + t)
  let res: Row[] = [], hidden = 0
  const best: Row[] = [], first: Row[] = []
  for (let k = 0; k < rows.length; k++) {
    const r = rows[k]
    if (!terms.every(t => hay[k].includes(t))) continue
    if (useFilter && !pass(r)) { if (terms.length && passExcept(r, 'sec')) hidden++; continue }
    if (terms.length && terms.every(t => kwh[k].includes(t))) first.push(r); else if (terms.length && terms.every(t => top[k].includes(t))) best.push(r); else res.push(r)
  }
  res = first.concat(best, res)
  if (!terms.length) res.sort((a, b) => (b[I.date] || '').slice(0, 4).localeCompare((a[I.date] || '').slice(0, 4)) || ((a[I.nr] || 0) - (b[I.nr] || 0)))
  return { res, hidden, terms }
}
/* search on the map: results drop down under the field, picking one flies to its dot */
/* The empty search field types example searches by itself, so people see what they can look for. It stops as soon as the field is used. */
let mqBase = '', exOn = false, exTimer = 0
const EXAMPLES = ['Swissair 111', 'Boeing 737', 'Zurich', 'Air France 447', 'Cessna 172', 'Heathrow', 'Concorde', 'MH370', 'Tenerife', 'HB-IWF']
function exStop() { clearTimeout(exTimer); exOn = false; const mq = document.getElementById('mq') as HTMLInputElement | null; if (mq && mqBase) mq.placeholder = mqBase }
function exStart() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !rows.length) return
  const mq = document.getElementById('mq') as HTMLInputElement
  const list = EXAMPLES.filter(e => searchRows(e, false).res.length > 0)
  if (!list.length) return
  let k = 0
  const idle = () => document.activeElement === mq || !!mq.value || document.hidden || document.getElementById('mapview')!.classList.contains('hidden') || !!document.querySelector('.onb')
  const wait = (ms: number, f: () => void) => { exTimer = window.setTimeout(f, ms) }
  const round = () => {
    if (idle()) { exOn = false; mq.placeholder = mqBase; wait(3000, round); return }
    exOn = true
    const word = list[k++ % list.length]; let i = 0
    const type = () => { if (idle()) { exOn = false; mq.placeholder = mqBase; wait(3000, round); return } mq.placeholder = word.slice(0, ++i) + (i < word.length ? '|' : ''); if (i < word.length) wait(75, type); else wait(1500, del) }
    const del = () => { if (idle()) { exOn = false; mq.placeholder = mqBase; wait(3000, round); return } mq.placeholder = word.slice(0, --i); if (i > 0) wait(32, del); else { exOn = false; mq.placeholder = mqBase; wait(3200, round) } }
    type()
  }
  clearTimeout(exTimer); wait(3500, round)
}
function closeMres() { document.getElementById('mres')?.classList.add('hidden'); document.body.classList.remove('searching') }
function drawMres() {
  const mq = document.getElementById('mq') as HTMLInputElement, box = document.getElementById('mres')!
  const q = mq.value.trim()
  document.getElementById('mqx')!.classList.toggle('hidden', !mq.value)
  if (!q || !rows.length) { closeMres(); return }
  const { res } = searchRows(q, false), inList = searchRows(q, true).res.length
  document.body.classList.add('searching'); box.classList.remove('hidden')
  box.innerHTML = res.length ? res.slice(0, 25).map(r => `<button data-id="${esc(r[I.id])}"><span class="mono">${esc((r[I.date] || '').slice(0, 4))}</span><span><b>${esc(r[I.fn] || r[I.title])}</b><span class="sub">${esc(r[I.fn] ? r[I.title] : placeLine(r))}</span></span></button>`).join('')
    + (res.length > 25 && inList > 25 ? `<button class="mall" id="mall">Show ${inList === res.length ? 'all ' : ''}${inList.toLocaleString('en')} matches as a list</button>` : '')
    : '<p class="sub mnone">No cases match. Wingtale covers airline accidents from 1990 and other flights from 2000.</p>'
  box.scrollTop = 0
  box.querySelectorAll<HTMLButtonElement>('[data-id]').forEach(b => b.onclick = () => {
    const r = byId.get(b.dataset.id!)!; mq.blur(); mq.value = ''; drawMres(); peek(null)
    if (custom && !custom.ids.has(r[I.id])) clearCustom()
    if (!pass(r)) {
      const secOk = !filt.sec.size || GROUPS.find(g => g.key === 'sec')!.opts.some(([k, , f]) => filt.sec.has(k) && f(r))
      GROUPS.forEach(g => { if (g.key === 'sec' && secOk) return; filt[g.key].clear(); store('wt-f-' + g.key, []) })
      yRange[0] = yRange[1] = 0; store('wt-f-years', yRange); clearCustom(false); refreshMap(); syncBadges(); hint('Filters cleared to show this case')
    }
    if (r[I.lat] == null) { location.hash = 'case/' + encodeURIComponent(r[I.id]); return }
    select(r[I.id])
  })
  const all = document.getElementById('mall'); if (all) all.onclick = () => { listState.q = q; listState.shown = 50; mq.value = ''; closeMres(); location.hash = 'list' }
}
{ const mq = document.getElementById('mq') as HTMLInputElement
  mq.oninput = drawMres; mq.onfocus = () => { exOn = false; mq.placeholder = mqBase; drawMres() }
  mq.onkeydown = e => { if (e.key === 'Enter') mq.blur(); if (e.key === 'Escape') { mq.value = ''; drawMres(); mq.blur() } }
  document.getElementById('mqx')!.onclick = () => { mq.value = ''; drawMres(); mq.focus() } }
let pulseRaf = 0
function pulse() {
  cancelAnimationFrame(pulseRaf)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const t0 = performance.now()
  const step = (t: number) => {
    if (!selected || document.getElementById('mapview')!.classList.contains('hidden')) return
    if (map.getLayer('sel-ring') && !document.getElementById('mapview')!.classList.contains('hidden')) {
      const k = ((t - t0) % 1700) / 1700
      map.setPaintProperty('sel-ring', 'circle-radius', 11 + k * 15); map.setPaintProperty('sel-ring', 'circle-stroke-opacity', 1 - k)
    }
    pulseRaf = requestAnimationFrame(step)
  }
  pulseRaf = requestAnimationFrame(step)
}
function fill() {
  const { res, hidden, terms } = searchRows(listState.q, true)
  const sl = document.getElementById('sortlbl'); if (sl) sl.textContent = terms.length ? 'Best match first' : 'Newest first'
  document.getElementById('cnt')!.textContent = `${res.length.toLocaleString('en')} ${res.length === 1 ? 'case' : 'cases'}${nActive() || custom ? ', filtered' : ''}`
  document.getElementById('lsmode')!.textContent = custom ? 'From Stats' : filt.sec.size === 1 && filt.sec.has('c') ? 'Airlines only' : filt.sec.size ? 'Filtered' : 'All flights'
  const items = document.getElementById('items')!
  const od = document.getElementById('otd'); if (od) od.innerHTML = terms.length || nActive() || custom ? '' : onThisDay()
  if (!res.length) {
    items.innerHTML = `<div class="empty">No cases match. Wingtale covers airline accidents from 1990 and other flights from 2000, so older accidents like Tenerife 1977 are not in it yet.${hidden ? `<br><br><button class="more" id="showall">Show ${hidden} ${hidden === 1 ? 'match' : 'matches'} in All flights</button>` : ' Try fewer words or change the filter.'}</div>`
    const b = document.getElementById('showall'); if (b) b.onclick = () => setSec([])
    return
  }
  items.innerHTML = res.slice(0, listState.shown).map(r => itemHtml(r)).join('')
    + (res.length > listState.shown ? `<button class="more" id="more">Show more</button>` : '')
    + (hidden && terms.length ? `<button class="more" id="showall">Show ${hidden} more ${hidden === 1 ? 'match' : 'matches'} in All flights</button>` : '')
  const m = document.getElementById('more'); if (m) m.onclick = () => { listState.shown += 100; fill() }
  const sa = document.getElementById('showall'); if (sa) sa.onclick = () => setSec([])
}

function family(ac?: string) {
  if (!ac) return ''
  const a = ac.replace(/^(The )?/, '')
  const mm = a.match(/^(Boeing|Airbus|Embraer|Bombardier|ATR|McDonnell Douglas|Douglas|Fokker|Cessna|Piper|Beechcraft|Cirrus|Robinson|Bell|Pilatus|Diamond|Mooney|de Havilland( Canada)?|Antonov|Tupolev|Ilyushin|Yakovlev|Let|Saab|Dornier|BAe|British Aerospace|Lockheed|Sukhoi|Eurocopter|Airbus Helicopters|Sikorsky|Agusta\w*)\s*([A-Z]{0,3}-?\d{1,3})/i)
  return mm ? (mm[1] + ' ' + mm[mm.length - 1].replace(/-/g, '')).toLowerCase() : ''
}
function related(r: Row) {
  const fam = family(r[I.ac]), out: Row[] = []
  const ok = (x: Row) => x !== r && !x[I.nr] && x[I.sec] === r[I.sec]
  if (fam) for (const x of rows) { if (out.length >= 3) break; if (ok(x) && family(x[I.ac]) === fam) out.push(x) }
  if (out.length < 3 && r[I.cc]) for (const x of rows) { if (out.length >= 3) break; if (ok(x) && x[I.cc] === r[I.cc] && !out.includes(x)) out.push(x) }
  if (!out.length) return ''
  const why = fam && family(out[0][I.ac]) === fam ? 'Same aircraft type' : 'Also in ' + esc(cname(r[I.cc]) || r[I.cc])
  return `<section class="rel"><h2>Read next</h2><span class="note">${why}</span>${out.map(x => itemHtml(x)).join('')}</section>`
}
function itemHtml(r: Row) { return eRow(r) }
function onThisDay() {
  const now = new Date()
  for (let off = 0; off <= 3; off++) {
    const d = new Date(now.getTime() - off * 864e5), md = String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    const c = rows.filter(r => !r[I.nr] && r[I.sec] === 'c' && (r[I.date] || '').slice(5) === md && (r[I.date] || '').slice(0, 4) < String(now.getFullYear()))
    if (c.length) { const r = c.sort((a, b) => (b[I.img] || 0) - (a[I.img] || 0) || (b[I.fat] || 0) - (a[I.fat] || 0))[0]; const y = now.getFullYear() - +r[I.date].slice(0, 4)
      return `<a class="e-otd" href="#case/${encodeURIComponent(r[I.id])}"><span class="d"><b>${d.getDate()}</b><i>${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getMonth()]}<br>${r[I.date].slice(0, 4)}</i></span><span class="x"><span class="e-kick">${off ? 'This week' : 'On this day'} · ${y} ${y === 1 ? 'year' : 'years'} ago</span><span class="t">${esc(r[I.fn] || r[I.title])}</span><span class="m">${esc(placeLine(r))}${r[I.fat] ? ` · ${r[I.fat]} killed` : ''}</span></span></a>` }
  }
  return ''
}

/* ---------- case ---------- */
/* flight profile: five equal phase columns, a stylised path, the accident point marked */
const COLS = ['takeoff', 'climb', 'cruise', 'approach', 'landing'] as const
const COL_LABEL: Record<string, string> = { takeoff: 'Takeoff', climb: 'Climb', cruise: 'En route', approach: 'Approach', landing: 'Landing' }
const PHASE_TEXT: Record<string, string> = { ground: 'On the ground', takeoff: 'During takeoff', climb: 'During the climb', cruise: 'En route', maneuvering: 'While maneuvering', approach: 'On approach', landing: 'During landing' }
function profile(phase?: string) {
  if (!phase || !PHASE_TEXT[phase]) return ''
  const W = 340, G = 120, TOP = 44, cw = W / 5
  // path vertices at column borders
  const pts: [number, number][] = [[0, G], [cw, G - 8], [cw * 2, TOP], [cw * 3, TOP], [cw * 4, G - 10], [W, G]]
  const yAt = (x: number) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0) } return G }
  const col = phase === 'maneuvering' ? 2 : phase === 'ground' ? 0 : COLS.indexOf(phase as any)
  const x = phase === 'ground' ? 6 : col * cw + cw * (phase === 'climb' ? 0.7 : 0.5)
  const y = phase === 'ground' ? G : phase === 'landing' ? G - 6 : yAt(x)
  const line = (p: [number, number][]) => p.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('')
  const before = [...pts.filter(p => p[0] < x), [x, y] as [number, number]]
  const after = [[x, y] as [number, number], ...pts.filter(p => p[0] > x)]
  const inAir = y < G - 4
  const grid = [1, 2, 3, 4].map(i => `<line x1="${i * cw}" y1="${TOP - 18}" x2="${i * cw}" y2="${G}" stroke="currentColor" stroke-opacity=".14"/>`).join('')
  const labels = COLS.map((p, i) => `<text x="${i * cw + cw / 2}" y="${G + 24}" text-anchor="middle" font-size="12" font-weight="${i === col ? 700 : 500}" style="fill:${i === col ? 'var(--accent-text)' : 'currentColor'}" fill-opacity="${i === col ? 1 : .55}">${COL_LABEL[p]}</text>`).join('')
  const band = `<rect x="${col * cw + 2}" y="${TOP - 18}" width="${cw - 4}" height="${G - TOP + 18}" rx="8" fill="#FF4F00" fill-opacity=".07"/>`
  const drop = inAir ? `<line x1="${x}" y1="${y + 7}" x2="${x}" y2="${G}" stroke="#FF4F00" stroke-width="1.5" stroke-dasharray="2 3"/><path d="M${x - 6} ${G - 6}l12 12M${x + 6} ${G - 6}l-12 12" stroke="#FF4F00" stroke-width="2" stroke-linecap="round"/>` : ''
  return `<section><h2>Phase of flight</h2><p class="phase-line">${PHASE_TEXT[phase]}</p><svg class="fprof" viewBox="-2 0 ${W + 4} ${G + 36}" width="100%" role="img" aria-label="Flight profile. The accident happened ${PHASE_TEXT[phase].toLowerCase()}.">
    ${band}${grid}
    <line x1="0" y1="${G}" x2="${W}" y2="${G}" stroke="currentColor" stroke-opacity=".35" stroke-width="1"/>
    <path d="${line(after)}" fill="none" stroke="currentColor" stroke-opacity=".28" stroke-width="2" stroke-dasharray="4 5" stroke-linejoin="round"/>
    <path d="${line(before)}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${drop}
    <circle cx="${x}" cy="${y}" r="11" fill="#FF4F00" fill-opacity=".18"/><circle cx="${x}" cy="${y}" r="5.5" fill="#FF4F00" stroke="#fff" stroke-width="2"/>
    ${labels}</svg><span class="note legend-f"><span><i class="sw"></i>Flown</span><span><i class="sw d"></i>Planned</span><span>Simplified, not to scale</span></span></section>`
}
async function chunk(n: number) {
  if (!chunkCache.has(n)) chunkCache.set(n, await (await fetch(`${BASE}data/c/${String(n).padStart(2, '0')}.json`)).json())
  return chunkCache.get(n)!
}
function sentences(t: string) {
  const out: string[] = []; let cur = ''
  for (const part of t.split(/(\.\s+)(?=[A-Z])/)) {
    if (/^\.\s+$/.test(part)) { if (/\b(St|Mt|Mr|Mrs|Dr|No|Inc|Ltd|Co|approx|U\.S)$/.test(cur)) cur += part; else { out.push(cur + '.'); cur = '' } } else cur += part
  }
  if (cur) out.push(cur)
  return out
}
const safeUrl = (u?: string) => /^https?:\/\//i.test(u || '') ? esc(u) : '#'
const LICENCE: Record<string, string> = {
  US: 'NTSB reports are works of the U.S. government and in the public domain.',
  UK: 'Contains public sector information licensed under the Open Government Licence v3.0.',
  AU: 'Based on ATSB material, licensed under Creative Commons Attribution 4.0.',
  FR: 'Based on BEA material, reused under French public information law with the source named.',
  CH: 'Based on the report of the Swiss Transportation Safety Investigation Board (SUST).',
  DE: 'Based on the report of the German BFU.',
  AT: 'Based on the report of the Austrian Safety Investigation Authority (SUB).',
  W: 'Based on the report of the national investigation authority.',
  NR: 'Basic facts from public records. No official report was available to us.',
}
const SB_URL = 'https://vufiiiryvgwlujgjlbns.supabase.co/rest/v1/feedback', SB_KEY = 'sb_publishable_flaB0G2dx7jtQI14Pj5D3g_KDprMSXT'
function openFeedback(caseId: string, title: string) {
  const sh = document.getElementById('sheet')!
  let kind = 'error'
  const draw = (state = '') => {
    sh.innerHTML = `<div class="sheet-in"><div class="head"><h2>Report a problem</h2><button class="x" id="fbx" aria-label="Close">${ic('close')}</button></div>
      <p class="sub" style="margin:8px 0 0">${esc(title)}</p>
      ${state === 'sent' ? '<p style="margin:20px 0 8px;font-size:17px">Thank you. We read every message and correct the case if needed.</p><div class="sheet-foot"><button class="cta" id="fbd">Close</button></div>' : `
      <section><h3>What is this about?</h3><div class="wrap">${[['error', 'Something is wrong'], ['missing', 'Something is missing'], ['idea', 'Idea'], ['other', 'Other']].map(([k, l]) => `<button class="chip${k === kind ? ' on' : ''}" data-k="${k}">${l}</button>`).join('')}</div></section>
      <section><h3><label for="fbm">Your message</label></h3><textarea id="fbm" rows="5" maxlength="2000" placeholder="For example the date or place is wrong" class="fbtext"></textarea></section>
      ${state === 'err' ? '<p class="killed" style="margin:8px 0 0">Sending failed. Check your connection and try again.</p>' : ''}
      <div class="sheet-foot"><button class="cta" id="fbs">Send</button></div>`}</div>`
    sh.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k!; const m = (document.getElementById('fbm') as HTMLTextAreaElement).value; draw(); (document.getElementById('fbm') as HTMLTextAreaElement).value = m })
    const close = () => sh.classList.add('hidden')
    document.getElementById('fbx')!.onclick = close
    const d = document.getElementById('fbd'); if (d) d.onclick = close
    const send = document.getElementById('fbs')
    if (send) send.onclick = async () => {
      const msg = (document.getElementById('fbm') as HTMLTextAreaElement).value.trim()
      if (msg.length < 3) { const t = document.getElementById('fbm') as HTMLTextAreaElement; t.focus(); t.placeholder = 'Please write a few words first'; return }
      send.textContent = 'Sending'; (send as HTMLButtonElement).disabled = true
      try {
        const r = await fetch(SB_URL, { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ case_id: caseId, kind, message: msg }) })
        if (r.ok) draw('sent'); else { draw('err'); const t = document.getElementById('fbm') as HTMLTextAreaElement | null; if (t) t.value = msg }
      } catch { draw('err'); const t = document.getElementById('fbm') as HTMLTextAreaElement | null; if (t) t.value = msg }
    }
  }
  draw(); sh.classList.remove('hidden'); sh.onclick = e => { if (e.target === sh) sh.classList.add('hidden') }
}
let fsMap: maplibregl.Map | null = null
function openFullMap(c: any) {
  let el = document.getElementById('fsmap')
  if (!el) { el = document.createElement('div'); el.id = 'fsmap'; el.className = 'fsmap'; document.body.appendChild(el) }
  el.innerHTML = `<div id="fsm"></div><button class="circ fsx" id="fsx" aria-label="Close map">${ic('close')}</button><span class="coord fsc">${esc(c.place || '')}${c.exact ? '' : ' · approximate position'}</span>`
  el.classList.remove('hidden')
  fsMap?.remove()
  fsMap = new maplibregl.Map({ container: 'fsm', style: STYLE(dark), center: [c.lng, c.lat], zoom: c.exact ? 12 : 9, attributionControl: false })
  fsMap.on('style.load', () => {
    fsMap!.addSource('p', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [c.lng, c.lat] } } })
    fsMap!.addLayer({ id: 'r', type: 'circle', source: 'p', paint: { 'circle-radius': c.exact ? 18 : 44, 'circle-color': 'rgba(255,79,0,.12)', 'circle-stroke-width': 1.5, 'circle-stroke-color': dark ? '#fff' : '#111' } })
    fsMap!.addLayer({ id: 'd', type: 'circle', source: 'p', paint: { 'circle-radius': 7, 'circle-color': '#FF4F00', 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' } })
  })
  document.getElementById('fsx')!.onclick = closeFullMap
}
function closeFullMap() { document.getElementById('fsmap')?.classList.add('hidden'); fsMap?.remove(); fsMap = null }
let mini: maplibregl.Map | null = null
let caseToken = 0
function renderLocked(v: HTMLElement, r: Row) {
  const read = readsToday().map(i => byId.get(i)).filter(Boolean) as Row[]
  v.innerHTML = `<div class="page ed e-lock"><div class="e-top"><b><button class="e-backb" id="lkback" aria-label="Back">${ic('back', 18)}</button>Back</b><span>${FREE_PER_DAY} of ${FREE_PER_DAY} free cases read today</span></div>
    <p class="e-kick">Daily limit</p><h1 class="e-h1">You have read your ${FREE_PER_DAY} free cases for today</h1>
    <p class="e-lede">You get ${FREE_PER_DAY} more tomorrow. With Wingtale Plus you can keep reading now.</p>
    <div class="e-sech"><span class="e-kick">The case you wanted</span></div>
    <div class="e-row still"><span class="yr">${esc((r[I.date] || '').slice(0, 4))}</span><span class="bd"><span class="t">${esc(r[I.title])}</span><span class="m"><span>${esc(placeLine(r))}</span>${r[I.fat] ? `<span><b>${r[I.fat]} killed</b></span>` : ''}</span></span>${thumbOf(r) ? `<img src="${thumbOf(r)}" alt="">` : ''}</div>
    <button class="e-cta" id="lkplus">See Wingtale Plus ${ARROW}</button>
    <p class="e-note">Saved cases, the story of the day and the map stay open.</p>
    <div class="e-sech"><span class="e-kick">Read today</span><span>Still open</span></div>${read.map(x => eRow(x)).join('')}</div>`
  v.scrollTop = 0
  document.getElementById('lkback')!.onclick = () => (inApp > 0 ? history.back() : (location.hash = ''))
  document.getElementById('lkplus')!.onclick = () => openPaywall(`You have read your ${FREE_PER_DAY} free cases for today`)
}
async function renderCase(id: string) {
  const tok = ++caseToken
  const v = document.getElementById('caseview')!
  const r = byId.get(id)
  const backRow = `<div class="btns-static"><button class="circ" onclick="location.hash='list'" aria-label="Back to cases">${ic('back')}</button></div>`
  if (!r) { mini?.remove(); mini = null; v.innerHTML = backRow + '<div class="loading">This case was not found.<br><br><a class="more" style="display:flex;align-items:center;justify-content:center" href="#list">Back to cases</a></div>'; return }
  if (!allowCase(id)) { mini?.remove(); mini = null; renderLocked(v, r); return }
  v.innerHTML = backRow + '<div class="loading">Loading the case</div>'
  let c: any
  try { c = (await chunk(r[I.chunk]))[id] } catch { if (tok === caseToken) v.innerHTML = backRow + `<div class="loading">This case could not be loaded. Check your connection.<br><br><button class="more" id="retry">Try again</button></div>`; const b = document.getElementById('retry'); if (b) b.onclick = () => renderCase(id); return }
  if (tok !== caseToken) return
  if (!c) { v.innerHTML = backRow + '<div class="loading">This case was not found.<br><br><a class="more" href="#list">Back to cases</a></div>'; return }
  countRead(id); noteRead()
  const isSaved = saved.has(id)
  const prelim = !c.nr && !c.pc && (c.date || '') >= String(new Date().getFullYear() - 3) && /\bpreliminary\b|investigation (is |was )?(still )?(ongoing|continu)/i.test((c.summary || '') + ' ' + (c.pc_note || ''))
  const kind = prelim ? 'preliminary report' : 'final report'
  const inj: Record<string, string> = { fatal: 'Fatal', serious: 'Serious injuries', minor: 'Minor injuries', none: 'No injuries' }
  const cat = c.cat ? c.cat[0].toUpperCase() + c.cat.slice(1) : null
  const W: Record<string, string> = { VMC: 'Good visibility (VMC)', IMC: 'Instrument conditions (IMC)' }
  const facts: [string, string | number | null, boolean?][] = [['Aircraft', c.aircraft], ['Category', cat ? cat.replace('Airplane single engine', 'Single engine airplane').replace('Airplane multi engine', 'Multi engine airplane') : null], ['Registration', c.reg, true], ['Operation', c.op ? c.op.replace('_', ' ').replace(/^./, (s: string) => s.toUpperCase()) : null],
    ['Weather', W[c.weather] || null], ['Pilot age', c.age], ['Pilot flying hours', c.hours ? c.hours.toLocaleString('en') : null], ['Investigated by', c.nr ? null : c.auth?.[1]]]
  v.innerHTML = `<header class="bar" id="bar"><button class="circ" id="cb2" aria-label="Back">${ic('back')}</button><span>${esc(c.reg || fmtDate(c.date))}</span><button class="circ" id="sv2" aria-pressed="${isSaved}" aria-label="${isSaved ? 'Saved, tap to remove' : 'Save'}">${ic('save', 18, isSaved ? 'currentColor' : 'none')}</button></header><div class="hero${c.img ? ' photo' : c.lat == null ? ' nomap' : ''}">${c.img ? `<img class="hphoto" src="${BASE}img/${c.img.src ? c.img.src : encodeURIComponent(id)}.jpg" alt="${esc((c.img.exact ? 'The aircraft involved, ' : c.img.broad ? 'A similar aircraft, not the one involved, ' : 'The same aircraft type, not the one involved, ') + (c.aircraft || ''))}"><a class="credit" href="${safeUrl(c.img.page)}" target="_blank" rel="noopener">${c.img.exact ? 'This aircraft' : c.img.broad ? 'Similar aircraft' : 'Same type'} · Photo ${esc(c.img.artist)} · ${esc(c.img.license)}</a>` : '<div id="mini" aria-label="Map of the accident site. Tap to open."></div><span class="expand">Tap to explore</span>'}
    <div class="btns"><button class="circ" id="cb" aria-label="Back">${ic('back')}</button><button class="pill" id="sv" aria-pressed="${isSaved}">${ic('save', 18, isSaved ? 'currentColor' : 'none')}${isSaved ? 'Saved' : 'Save'}</button></div>
    ${c.lat != null && !c.img ? `<span class="coord">${Math.abs(c.lat).toFixed(3)}° ${c.lat >= 0 ? 'N' : 'S'}, ${Math.abs(c.lng).toFixed(3)}° ${c.lng >= 0 ? 'E' : 'W'} · ${c.exact ? 'site from report' : 'approximate'}</span>` : ''}</div>
  <article class="case"><div>
    <span class="reg">${c.reg ? `<span class="tag">${esc(c.reg)}</span>` : ''}${prelim ? '<span class="tag tag-outline">Preliminary</span>' : ''}<span class="rest">${esc(fmtDate(c.date))} · ${esc(placeLine(r))}</span></span>
    ${c.flight_name && !fold(c.headline).includes(fold(c.flight_name)) ? `<span class="fn">${esc(c.flight_name)}</span>` : ''}<h1>${esc(c.headline)}</h1>
    <span class="src">${c.nr ? 'Facts from public records · <a href="' + safeUrl(c.url) + '" target="_blank" rel="noopener">Wikipedia article</a>' : esc(c.auth?.[0] || '') + ' ' + kind}${!c.nr && c.url ? ` · <a href="${safeUrl(c.url)}" target="_blank" rel="noopener">${c.url_search ? 'search on BFU site' : 'read original'}</a>` : ''}</span></div>
    <div class="toll"><div><b style="${c.fat ? 'color:var(--accent-text)' : ''}">${c.fat ? c.fat : c.injury === 'fatal' || c.injury === 'unknown' || c.fat == null ? '?' : 0}</b><span>killed</span></div><div><b class="sm">${esc(inj[c.injury] || 'Not stated')}</b><span>worst injury</span></div></div>
    <section><h2>What happened</h2>${sentences(c.summary || '').reduce((a: string[], s: string, i: number) => { const k = Math.floor(i / 2); a[k] = (a[k] ? a[k] + ' ' : '') + s; return a }, []).map((p: string) => `<p>${esc(p)}</p>`).join('')}</section>
    ${c.nr ? `<div class="nrbox"><b>${(c.date || '') >= '2024' ? 'Investigation still open' : 'No public final report'}</b><span>${(c.date || '') >= '2024' ? 'The final report is not published yet, so this page shows the basic facts only.' : 'No official report could be found online, so this page shows the basic facts only.'}</span>${c.report_url ? `<a href="${safeUrl(c.report_url)}" target="_blank" rel="noopener">Investigation authority website</a>` : ''}</div>` : ''}
    ${c.rimg && c.rimg.length ? `<section class="rgal"><h2>From the report</h2>${c.rimg.map((g: any) => `<figure><img src="${BASE}img/r/${encodeURIComponent(g.f)}" alt="${esc(g.cap)}" loading="lazy" width="${g.w}" height="${g.h}"><figcaption>${esc(g.cap)}</figcaption></figure>`).join('')}<span class="note">Images from the ${esc(c.auth?.[0] || 'official')} report${c.src === 'US' ? ', public domain' : ''}.</span></section>` : ''}
    ${c.wiki_sum ? `<section><h2>Public summary</h2><p>${esc(c.wiki_sum)}</p><span class="note">From <a href="${safeUrl(c.url)}" target="_blank" rel="noopener">Wikipedia</a>, licensed under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>, not from an official report</span></section>` : ''}
    ${/hijack|shot down|missile|bomb exploded|bomb had exploded/i.test(c.summary || '') ? '' : profile(c.phase)}
    ${c.img && c.lat != null ? `<section><h2>Where it happened</h2><div class="minibox"><div id="mini" aria-label="Map of the accident site. Tap to open."></div><span class="expand">Tap to explore</span><span class="coord">${Math.abs(c.lat).toFixed(3)}° ${c.lat >= 0 ? 'N' : 'S'}, ${Math.abs(c.lng).toFixed(3)}° ${c.lng >= 0 ? 'E' : 'W'} · ${c.exact ? 'site from report' : 'approximate'}</span></div></section>` : ''}
    <section><h2>Facts</h2>${facts.filter(f => f[1] != null && f[1] !== '').map(f => `<div class="fact"><span>${f[0]}</span><span${f[2] ? ' class="mono"' : ''}>${esc(f[1])}</span></div>`).join('')}</section>
    ${c.long ? `<section class="longbox" id="longbox"><div class="storycard"><span class="kick" id="longkick">The full story</span><p class="st">The whole flight from start to finish, with timeline and key findings</p><button class="cta" id="longbtn">Read the full story</button></div></section>` : ''}
    ${c.pc ? `<section><h2>Official cause</h2><p class="serif">${esc(c.pc)}</p>${c.pc_note ? `<span class="note">${esc(c.pc_note)}</span>` : ''}</section>` : ''}
    ${c.lesson ? `<section class="lesson"><span class="k">What to take from it</span><p>${esc(c.lesson)}</p><span class="note">Our takeaway, based on the ${esc(c.auth?.[0] || '')} findings</span></section>` : ''}
    ${c.url && !c.nr ? `<a class="cta" href="${safeUrl(c.url)}" target="_blank" rel="noopener">${c.url_search ? 'Find the report on the BFU site' : 'Read the original report'}</a>` : ''}
    ${limitOn && !plus && !limitFree(id) ? `<p class="e-left"><span>${readsToday().length} of ${FREE_PER_DAY} free cases read today</span><button id="lmplus">Read without a limit ${ARROW}</button></p>` : ''}
    ${related(r)}
    <section class="about"><h2>About this case</h2>
      <p>${c.nr ? 'Wingtale lists this accident with the basic facts only.' : `The summary, phase, takeaway and wording on this page were written by AI from the ${kind} of ${esc(c.auth?.[1] || 'the national investigation authority')} and checked against it a second time. If anything differs, the official report is right.${prelim ? ' The investigation is not finished, so causes and details can still change.' : ''}`}</p>
      <p class="note">${esc(LICENCE[c.src] || LICENCE.W)} Map data © OpenStreetMap contributors, OpenFreeMap.</p>
      <button class="textlink" id="fbopen">Report a problem with this case</button>
    </section>
  </article>
`
  v.scrollTop = 0
  const back = () => (inApp > 0 ? history.back() : (location.hash = 'list'))
  document.getElementById('cb')!.onclick = back; document.getElementById('cb2')!.onclick = back
  const toggleSave = () => {
    saved.has(id) ? saved.delete(id) : saved.add(id); store('wt-saved', [...saved]); const on = saved.has(id)
    const b = document.getElementById('sv')!; b.innerHTML = `${ic('save', 18, on ? 'currentColor' : 'none')}${on ? 'Saved' : 'Save'}`; b.setAttribute('aria-pressed', String(on))
    const s2 = document.getElementById('sv2')!; s2.innerHTML = ic('save', 18, on ? 'currentColor' : 'none'); s2.setAttribute('aria-pressed', String(on)); s2.setAttribute('aria-label', on ? 'Saved, tap to remove' : 'Save')
    if (filt.mine.size) refreshMap()
  }
  document.getElementById('sv')!.onclick = toggleSave; document.getElementById('sv2')!.onclick = toggleSave
  document.getElementById('fbopen')!.onclick = () => openFeedback(id, c.headline)
  { const lm = document.getElementById('lmplus'); if (lm) lm.onclick = () => openPaywall() }
  const lb = document.getElementById('longbtn')
  if (lb && !canRead(id)) { lb.innerHTML = `${ic('lock', 18)}Read the full story`; document.getElementById('longkick')!.textContent = 'Wingtale Plus' }
  if (lb) lb.onclick = async () => {
    if (!canRead(id)) { openPaywall(); return }
    lb.textContent = 'Loading the story'
    try {
      const L = await (await fetch(`${BASE}data/long/${encodeURIComponent(id)}.json`)).json()
      document.getElementById('longbox')!.innerHTML = `<h2>The full story</h2><span class="note">Written with AI from the official report, checked against it. The report has the final word.</span>`
        + L.sections.map((s: any) => `<h3 class="lsec">${esc(s.title)}</h3>${s.paragraphs.map((p: string) => `<p>${esc(p)}</p>`).join('')}`).join('')
        + (L.timeline?.length ? `<h3 class="lsec">Timeline</h3><ol class="tline">${L.timeline.map((t: any) => `<li>${/\d/.test(t.time || '') ? `<b>${esc(t.time)}</b>` : ''}<span>${esc(t.event)}</span></li>`).join('')}</ol>` : '')
        + (L.findings?.length ? `<h3 class="lsec">Key findings</h3><ul class="flist">${L.findings.map((f: string) => `<li>${esc(f)}</li>`).join('')}</ul>` : '')
        + (L.recommendations?.length ? `<h3 class="lsec">Safety recommendations</h3><ul class="flist">${L.recommendations.map((f: string) => `<li>${esc(f)}</li>`).join('')}</ul>` : '')
    } catch { lb.textContent = 'Could not load. Tap to try again' }
  }
  v.onscroll = () => { const bar = document.getElementById('bar'); if (!bar) return; bar.classList.toggle('on', v.scrollTop > 240); bar.style.setProperty('--rp', String(Math.min(1, v.scrollTop / Math.max(1, v.scrollHeight - v.clientHeight)))) }
  mini?.remove(); mini = null
  if (c.lat != null) {
    mini = new maplibregl.Map({ container: 'mini', style: STYLE(dark), center: [c.lng, c.lat], zoom: c.exact ? 11 : 9, interactive: false, attributionControl: false })
    document.getElementById('mini')!.onclick = () => openFullMap(c)
    document.getElementById('mini')!.setAttribute('role', 'button')
    mini.on('error', () => { if (!mini?.isStyleLoaded() && !c.img) document.querySelector('.hero')?.classList.add('nomap') })
    mini.on('style.load', () => {
      mini!.addSource('p', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [c.lng, c.lat] } } })
      mini!.addLayer({ id: 'r', type: 'circle', source: 'p', paint: { 'circle-radius': c.exact ? 16 : 40, 'circle-color': 'rgba(255,79,0,.12)', 'circle-stroke-width': 1.5, 'circle-stroke-color': dark ? '#fff' : '#111' } })
      mini!.addLayer({ id: 'd', type: 'circle', source: 'p', paint: { 'circle-radius': 6, 'circle-color': '#FF4F00', 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' } })
    })
  }
}


/* ---------- time on the map ---------- */
let tYear = 0, tTimer = 0
function applyTime() {
  if (!map.getLayer('pins')) return
  document.getElementById('lgCount')!.classList.toggle('hidden', !tYear)
  if (!tYear) { map.setFilter('pins', null); map.setPaintProperty('pins', 'circle-opacity', ['case', ['==', ['get', 'c'], 1], 0.95, dark ? 0.55 : 0.6]); map.setPaintProperty('pins', 'circle-stroke-opacity', 1); syncBadges(); return }
  map.setFilter('pins', ['<=', ['get', 'y'], tYear])
  map.setPaintProperty('pins', 'circle-opacity', ['case', ['==', ['get', 'y'], tYear], 1, ['>=', ['get', 'y'], tYear - 2], 0.55, 0.22])
  map.setPaintProperty('pins', 'circle-stroke-opacity', ['case', ['==', ['get', 'y'], tYear], 1, ['>=', ['get', 'y'], tYear - 2], 0.55, 0.22])
  document.getElementById('lgCount')!.textContent = `${tYear} · ${rows.filter(r => pass(r) && +(r[I.date] || '0').slice(0, 4) === tYear).length} accidents`
  document.getElementById('tyear')!.textContent = String(tYear)
  const rg = document.getElementById('trange') as HTMLInputElement
  rg.style.setProperty('--p', ((tYear - +rg.min) / (+rg.max - +rg.min) * 100) + '%')
}
document.getElementById('osmi')!.onclick = () => document.getElementById('osm')!.classList.toggle('hidden')
if (Capacitor.isNativePlatform()) { SystemBars.hide().catch(() => {}); document.addEventListener('visibilitychange', () => { if (!document.hidden) SystemBars.hide().catch(() => {}) }) }
function setupTime() {
  const bar = document.getElementById('timebar')!, rg = document.getElementById('trange') as HTMLInputElement, play = document.getElementById('tplay')!
  const max = Math.max(...rows.map(r => +(r[I.date] || '0').slice(0, 4))); rg.max = String(max)
  const stop = () => { clearInterval(tTimer); tTimer = 0; play.innerHTML = PLAY; play.setAttribute('aria-label', 'Play') }
  document.getElementById('btime')!.onclick = () => { bar.classList.toggle('hidden'); if (bar.classList.contains('hidden')) { stop(); tYear = 0; applyTime() } else { tYear = +rg.value; applyTime() } }
  document.getElementById('tclose')!.onclick = () => { bar.classList.add('hidden'); stop(); tYear = 0; applyTime() }
  rg.oninput = () => { stop(); tYear = +rg.value; applyTime() }
  play.onclick = () => {
    if (tTimer) { stop(); return }
    if (+rg.value >= max) rg.value = rg.min
    play.innerHTML = PAUSE; play.setAttribute('aria-label', 'Pause')
    tTimer = window.setInterval(() => { const v = +rg.value + 1; if (v > max) { stop(); return } rg.value = String(v); tYear = v; applyTime() }, 650)
  }
}

/* ---------- shared editorial pieces ---------- */
const ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
const DOWN = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
const yearOf = (r: Row) => +(r[I.date] || '0').slice(0, 4)
const num = (n: number) => n.toLocaleString('en')
const rowIdx = new Map<Row, number>()
let YMAX = 2026
// events that are in the data but were no accidents, labelled wherever they show up in a ranking
const TAGS: Record<string, string> = { 'w-e94f74e36d39': 'Shot down, not an accident', 'nr-4e486347b7c3': 'Shot down, not an accident', 'nr-a93be814009b': 'Shot down, not an accident', 'nr-0ea0de5b20f6': 'Shot down, not an accident', 'nr-01774d5d3fce': 'Shot down, not an accident',
  'nr-b4dcbabfc388': 'Bomb on board, not an accident', 'nr-d0c5a733d6db': 'Hijacked, not an accident', 'nr-6e8039a640fe': 'Hijacked, not an accident', 'nr-d2fcddb08070': 'Hijacked, not an accident', 'w-cf0fd1cb8d32': 'Never found, cause unknown' }
const thumbOf = (r: Row) => r[I.img] ? `${BASE}img/${encodeURIComponent(r[I.id])}_t.jpg` : r[I.tp] ? `${BASE}img/t/${r[I.tp]}_t.jpg` : ''
const restTitle = (r: Row) => {
  const t: string = r[I.title], fn: string = r[I.fn] || ''
  if (!fn) return t
  if (t.startsWith(fn)) return t.slice(fn.length).replace(/^[\s,]+/, '').replace(/^./, s => s.toUpperCase())
  const m = t.match(/^.{0,60}?\bflight\s+[A-Z]{0,3}\s?\d+[A-Z]?\s+/i)
  return m ? t.slice(m[0].length).replace(/^./, s => s.toUpperCase()) : t
}
function eRow(r: Row, o: { rank?: number; story?: boolean; pre?: string } = {}) {
  const th = thumbOf(r), t = o.story && r[I.fn] ? r[I.fn] : r[I.title]
  const fn = !o.story && r[I.fn] && !fold(r[I.title]).includes(fold(r[I.fn])) ? `<span class="fn">${esc(r[I.fn])}</span>` : ''
  const bits: string[] = []
  if (o.pre) bits.push(o.pre)
  if (o.rank) bits.push(esc((r[I.date] || '').slice(0, 4)))
  if (o.story) { if (PLUS_LIVE && !plus) bits.push(canRead(r[I.id]) ? '<b class="fr">Free</b>' : `<span class="lk">${ic('lock', 12)}Plus</span>`); if (r[I.ac]) bits.push(esc(r[I.ac])) } else bits.push(esc(placeLine(r)))
  if (r[I.fat]) bits.push(`<b>${r[I.fat]} killed</b>`); else if (o.story && r[I.inj] >= 0) bits.push('no deaths')
  if (r[I.nr] && !o.story) bits.push('<span class="nw">No public report</span>')
  if (!o.story && r[I.long]) bits.push('<b class="fs">Full story</b>')
  return `<a class="e-row" href="#case/${encodeURIComponent(r[I.id])}"><span class="yr">${o.rank ? String(o.rank).padStart(2, '0') : esc((r[I.date] || '').slice(0, 4))}</span><span class="bd">${fn}<span class="t">${esc(t)}</span><span class="m">${bits.filter(Boolean).map(b => `<span>${b}</span>`).join('')}</span>${TAGS[r[I.id]] ? `<span class="tg">${TAGS[r[I.id]]}</span>` : ''}</span>${th ? `<img src="${th}" alt="" loading="lazy" decoding="async">` : ''}</a>`
}
const qTerms = (q: string) => fold(q).replace(/[^a-z0-9]+/g, ' ').split(' ').filter(Boolean).map(t => ' ' + t)
const qMatch = (r: Row, terms: string[]) => { const k = rowIdx.get(r)!; return terms.every(t => hay[k].includes(t)) }

/* a set of cases handed from Stats to the map */
let custom: { ids: Set<string>; label: string } | null = null
function drawCustom() {
  const el = document.getElementById('cset')!
  el.classList.toggle('hidden', !custom); document.getElementById('legend')!.classList.toggle('hidden', !!custom)
  if (!custom) return
  el.innerHTML = `<span><b>${num(custom.ids.size)} ${custom.ids.size === 1 ? 'case' : 'cases'}</b>${esc(custom.label)}</span><button id="csetx">Show all</button>`
  document.getElementById('csetx')!.onclick = () => clearCustom()
}
function clearCustom(redraw = true) { if (!custom) return; custom = null; drawCustom(); if (redraw) { refreshMap(); syncBadges() } }
function showOnMap(list: Row[], label: string) {
  const pts = list.filter(r => r[I.lat] != null)
  if (!pts.length) { return }
  custom = { ids: new Set(pts.map(r => r[I.id])), label }; selected = null; peek(null)
  if (tYear) document.getElementById('tclose')!.click()
  location.hash = ''
  setTimeout(() => {
    drawCustom(); refreshMap(); syncBadges(); map.resize()
    let a = 180, b = 90, c = -180, d = -90
    for (const r of pts) { a = Math.min(a, r[I.lng]); c = Math.max(c, r[I.lng]); b = Math.min(b, r[I.lat]); d = Math.max(d, r[I.lat]) }
    if (c - a > 200) map.jumpTo({ center: [0, 25], zoom: globe ? 1 : Math.max(0, Math.log2(innerWidth / 512)) })
    else map.fitBounds([[a, Math.max(-80, b)], [c, Math.min(80, d)]], { padding: { top: 170, bottom: 150, left: 40, right: 40 }, maxZoom: 8, duration: 0 })
  }, 60)
}

/* ---------- stories ---------- */
const stS = { q: '', dec: '', shown: 40 }
const DEC: [string, string, (y: number) => boolean][] = [['', 'All', () => true], ['90', '1990s', y => y < 2000], ['00', '2000s', y => y >= 2000 && y < 2010], ['10', '2010s', y => y >= 2010 && y < 2020], ['20', '2020s', y => y >= 2020]]
function renderStories() {
  const v = document.getElementById('storiesview')!
  const key = [dark, plus, localDay()].join()
  if (v.dataset.k !== key) {
    v.dataset.k = key
    const feat = storyOfDay(), nAll = rows.filter(r => r[I.long]).length
    const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
    const d = feat ? (feat[I.date] || '').split('-') : []
    v.innerHTML = `<div class="page ed"><div class="e-top"><b>Stories</b><span>${today}</span></div>
      ${feat ? `<a class="e-op" href="#case/${encodeURIComponent(feat[I.id])}"><span class="e-kick">Story of the day${PLUS_LIVE && !plus ? ' · free to read today' : ''}</span><h1>${esc(feat[I.fn] || feat[I.title])}</h1>${feat[I.fn] ? `<span class="e-lede">${esc(restTitle(feat))}</span>` : ''}
        <img src="${BASE}img/${encodeURIComponent(feat[I.id])}.jpg" alt=""><span class="pc"><span class="e-credit" id="stcred"></span><span class="e-link">Read the story ${ARROW}</span></span>
        <span class="e-cells"><span><b>${esc(d[0] || '')}</b><i>${d[2] ? `${+d[2]} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+d[1] - 1]}` : 'year'}</i></span><span><b>${feat[I.fat] || 0}</b><i>killed</i></span>${feat[I.lens] ? `<span class="w"><b class="sm"><em style="background:${LCOL[feat[I.lens]]}"></em>${LENSES[feat[I.lens] - 1][1]}</b><i>cause, same colour as on the map</i></span>` : ''}</span></a>` : ''}
      <div class="e-arch"><h2>All stories</h2><span>${nAll} stories<button class="e-sbtn" id="stsb" aria-label="Search stories" aria-expanded="false">${ic('search', 18)}</button></span></div>
      <div class="e-stick"><label class="e-find${stS.q ? '' : ' hidden'}" id="stfind">${ic('search', 18)}<input id="stq" type="search" placeholder="Flight, aircraft or place" aria-label="Search stories" autocomplete="off" enterkeyhint="search"></label><div class="e-dec" id="stdec" role="group" aria-label="Decade"></div></div>
      <div id="stlist"></div></div>`
    const q = document.getElementById('stq') as HTMLInputElement
    q.value = stS.q
    q.oninput = () => { stS.q = q.value.trim(); stS.shown = 40; fillStories() }
    q.onkeydown = e => { if (e.key === 'Enter') q.blur() }
    v.onscroll = () => { const st = v.querySelector<HTMLElement>('.e-stick'); if (st) st.classList.toggle('stuck', st.getBoundingClientRect().top <= 0.5) }
    document.getElementById('stsb')!.onclick = () => { const f = document.getElementById('stfind')!, open = f.classList.toggle('hidden'); document.getElementById('stsb')!.setAttribute('aria-expanded', String(!open)); if (!open) q.focus(); else if (q.value) { q.value = ''; stS.q = ''; fillStories() } }
    if (feat) chunk(feat[I.chunk]).then(c => { const im = c[feat[I.id]]?.img, el = document.getElementById('stcred'); if (im && el) el.textContent = `${im.exact ? 'The aircraft involved' : 'Same type'}. Photo ${im.artist}, ${im.license}` }).catch(() => {})
  }
  fillStories()
}
function fillStories() {
  const terms = qTerms(stS.q)
  const hit = rows.filter(r => r[I.long] && (!terms.length || qMatch(r, terms)))
  const dec = DEC.find(x => x[0] === stS.dec)!
  const list = hit.filter(r => dec[2](yearOf(r))).sort((a, b) => (b[I.date] || '').localeCompare(a[I.date] || ''))
  const de = document.getElementById('stdec')!
  de.innerHTML = DEC.map(([k, l, f]) => `<button class="${k === stS.dec ? 'on' : ''}" data-d="${k}" aria-pressed="${k === stS.dec}">${l}<i>${hit.filter(r => f(yearOf(r))).length}</i></button>`).join('')
  de.querySelectorAll<HTMLButtonElement>('button').forEach(b => b.onclick = () => { stS.dec = b.dataset.d!; stS.shown = 40; fillStories() })
  const free = !terms.length && !stS.dec && PLUS_LIVE && !plus ? [...FREE_STORIES].map(i => byId.get(i)).filter(Boolean) as Row[] : []
  const el = document.getElementById('stlist')!
  el.innerHTML = (free.length ? `<div class="e-grp"><b>Always free</b><span>${free.length} stories</span></div>${free.map(r => eRow(r, { story: true })).join('')}` : '')
    + `<div class="e-grp"><b>${terms.length ? 'Matches' : dec[0] ? dec[1] : 'All'} ${list.length}</b><span>Newest first</span></div>`
    + (list.length ? list.slice(0, stS.shown).map(r => eRow(r, { story: true })).join('') + (list.length > stS.shown ? '<button class="more" id="stmore">Show more</button>' : '')
      : `<div class="e-empty"><b>No story matches</b><p>There are ${rows.filter(r => r[I.long]).length} full stories so far. All other accidents are on the map.</p><a class="e-link" href="#list">Search all cases ${ARROW}</a></div>`)
  const m = document.getElementById('stmore'); if (m) m.onclick = () => { stS.shown += 60; fillStories() }
  const sl = el.querySelector<HTMLAnchorElement>('.e-empty .e-link'); if (sl) sl.onclick = () => { listState.q = stS.q; listState.shown = 50 }
}

/* ---------- stats ---------- */
const FAM_T: [RegExp, string][] = [[/cessna (1)?72|\bc172\b|skyhawk|reims.*172|f172/, 'Cessna 172'], [/cessna (1)?50\b|cessna 152|cessna 15[02]|c152|cessna.*aerobat/, 'Cessna 150 and 152'], [/cessna 182|skylane/, 'Cessna 182'], [/pa-?32r?|cherokee (six|lance)/, 'Piper PA-32'], [/pa-?28|cherokee|warrior|archer|piper.*\barrow\b/, 'Piper PA-28'],
    [/pa-?18|super cub|j-?3 cub/, 'Piper Cub'], [/pa-?32|saratoga|\blance\b/, 'Piper PA-32'], [/pa-?46|malibu|meridian/, 'Piper PA-46'], [/sr ?2[02]\b|cirrus (design )?sr/, 'Cirrus SR20 and SR22'], [/da ?40|diamond.*40/, 'Diamond DA40'], [/da ?42/, 'Diamond DA42'], [/dr ?400|robin dr|dr\.? ?4/, 'Robin DR400'],
    [/bonanza|beech.*(35|36)\b|\ba36\b/, 'Beechcraft Bonanza'], [/baron|beech.*(55|58)\b/, 'Beechcraft Baron'], [/(^|[^i])king air|beech.*\b(b?200|[a-f]?90|b?350)\b/, 'Beechcraft King Air'], [/mooney|m20/, 'Mooney M20'], [/rv-?\d|van'?s/, "Van's RV"], [/pc-?12/, 'Pilatus PC-12'], [/pc-?6|pilatus.*porter/, 'Pilatus Porter'], [/caravan|(cessna|textron).*208/, 'Cessna 208 Caravan'],
    [/r ?22\b|robinson r22/, 'Robinson R22'], [/r ?44\b|robinson r44/, 'Robinson R44'], [/as ?350|h125|ecureuil|\bastar\b/, 'Airbus AS350 and H125'], [/bell 206|jetranger/, 'Bell 206'], [/ec ?135|h135/, 'Airbus EC135'], [/tbm ?[789]|socata tbm/, 'Socata TBM'],
    [/a32[01]|a319|a318|a32\dneo/, 'Airbus A320 family'], [/a330|a340/, 'Airbus A330 and A340'], [/737/, 'Boeing 737'], [/747/, 'Boeing 747'], [/757|767/, 'Boeing 757 and 767'], [/777/, 'Boeing 777'], [/atr ?(42|72)|atr-/, 'ATR 42 and 72'], [/dhc-?8|dash ?8|q400/, 'Dash 8'], [/crj|cl-?600|challenger/, 'Bombardier CRJ and Challenger'], [/md-?8\d|dc-?9/, 'DC-9 and MD-80'], [/embraer|erj|e1[79]0/, 'Embraer']]
const famOf = (ac?: string) => {
  const a = (ac || '').toLowerCase()
  for (const [re, n] of FAM_T) if (re.test(a)) return n
  return ''
}
const famName = new Map<Row, string>()
const famR = (r: Row) => { let f = famName.get(r); if (f === undefined) { f = famOf(r[I.ac]); famName.set(r, f) } return f }
function typeList(B: Row[]) {
  const m = new Map<string, Row[]>()
  for (const r of B) { const f = famR(r); if (!f || r[I.nr]) continue; if (!m.has(f)) m.set(f, []); m.get(f)!.push(r) }
  return [...m.entries()].filter(x => x[1].length >= 10).sort((a, b) => b[1].length - a[1].length)
}
const pct = (a: number, b: number) => b ? Math.round(a * 100 / b) + '%' : ''
function lensBars(list: Row[]) {
  const cs = LENSES.map(([id]) => list.filter(r => r[I.lens] === id).length), n = Math.max(1, ...cs)
  return `<div class="e-lb">${LENSES.map(([id, l], k) => [cs[k], `<div><span>${l}</span><i><em style="width:${Math.max(2, cs[k] * 100 / n)}%;background:${LCOL[id]}"></em></i><b>${cs[k]}</b></div>`] as [number, string]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]).join('')}</div>`
}
let airports: [string, string, number, number, string][] | null = null
const km = (a: number, b: number, c: number, d: number) => { const R = 6371, t = Math.PI / 180, x = Math.sin((c - a) * t / 2) ** 2 + Math.cos(a * t) * Math.cos(c * t) * Math.sin((d - b) * t / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)) }
const PHN = ['', 'On the ground', 'Takeoff', 'Climb', 'En route', 'Maneuvering', 'Approach', 'Landing']
const PHS = ['', 'Ground', 'Takeoff', 'Climb', 'Cruise', 'Turns', 'Approach', 'Landing']
const PHO = [1, 2, 3, 4, 5, 6, 7]
const sst = { air: load('wt-st-air', true) as boolean, yr: '', fatal: false, q: '', sort: 'k', shown: 30, year: 0, tq: '' }
const yrOpts = (): [string, string, number, number][] => [['', `1990 to ${YMAX}`, 1990, YMAX], ['l10', `${YMAX - 9} to ${YMAX}`, YMAX - 9, YMAX], ['20', '2020s', 2020, YMAX], ['10', '2010s', 2010, 2019], ['00', '2000s', 2000, 2009], ['90', '1990s', 1990, 1999]]
function sBase(o: { years?: boolean; fatal?: boolean; rep?: boolean } = {}) {
  const [, , a, b] = yrOpts().find(x => x[0] === sst.yr) || yrOpts()[0]
  return rows.filter(r => (!sst.air || r[I.sec] === 'c') && (!o.rep || !r[I.nr]) && (!o.years || (yearOf(r) >= a && yearOf(r) <= b)) && (!o.fatal || !sst.fatal || r[I.inj] === 3))
}
const sLabel = (o: { years?: boolean; fatal?: boolean }) => [sst.air ? 'airlines' : 'all flights', o.years && sst.yr ? yrOpts().find(x => x[0] === sst.yr)![1] : '', o.fatal && sst.fatal ? 'fatal only' : ''].filter(Boolean).join(', ')
function sFilters(o: { years?: boolean; fatal?: boolean; fixed?: [string, string] }) {
  const yl = (yrOpts().find(x => x[0] === sst.yr) || yrOpts()[0])[1]
  return `<div class="e-filt"><label class="${sst.air ? '' : 'ch'}"><span>Flights</span><b>${sst.air ? 'Airlines' : 'All flights'}${DOWN}</b><select id="sfF" aria-label="Flights"><option value="1"${sst.air ? ' selected' : ''}>Airlines</option><option value="0"${sst.air ? '' : ' selected'}>All flights</option></select></label>
    ${o.years ? `<label class="${sst.yr ? 'ch' : ''}"><span>Years</span><b>${yl}${DOWN}</b><select id="sfY" aria-label="Years">${yrOpts().map(([k, l]) => `<option value="${k}"${k === sst.yr ? ' selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
    ${o.fatal ? `<button id="sfT" class="${sst.fatal ? 'ch' : ''}" aria-pressed="${sst.fatal}"><span>Only fatal</span><b>${sst.fatal ? 'On' : 'Off'}<i class="e-tg${sst.fatal ? ' on' : ''}"><i></i></i></b></button>` : ''}
    ${o.fixed ? `<div><span>${o.fixed[0]}</span><b>${o.fixed[1]}</b></div>` : ''}</div>`
}
function wireFilters(re: () => void) {
  const reset = () => { sst.shown = 30; re() }
  const f = document.getElementById('sfF') as HTMLSelectElement | null; if (f) f.onchange = () => { sst.air = f.value === '1'; store('wt-st-air', sst.air); reset() }
  const y = document.getElementById('sfY') as HTMLSelectElement | null; if (y) y.onchange = () => { sst.yr = y.value; reset() }
  const t = document.getElementById('sfT'); if (t) t.onclick = () => { sst.fatal = !sst.fatal; buzz(); reset() }
  const r = document.getElementById('sfR'); if (r) r.onclick = () => { sst.yr = ''; sst.fatal = false; reset() }
}
const sRes = (n: number, of: number, what: string) => sst.yr || sst.fatal ? `<p class="e-res"><span><b>${num(n)}</b> of ${num(of)} ${what}</span><button id="sfR">Reset</button></p>` : ''
const sPage = (back: [string, string], kick: string, h1: string, lede: string, body: string) => `<div class="page ed e-st"><a class="e-back" href="#${back[0]}">${ic('back', 18)}${back[1]}</a><p class="e-kick">${kick}</p><h1 class="e-h1">${h1}</h1>${lede ? `<p class="e-lede">${lede}</p>` : ''}${body}</div>`
const sCells = (c: [string | number, string][], cls = '') => `<div class="e-cells ${cls}">${c.map(([b, l]) => `<span><b>${b}</b><i>${l}</i></span>`).join('')}</div>`
const lockTag = () => PLUS_LIVE && !plus ? `<span class="e-lktag">${ic('lock', 11)}Plus</span>` : ''
const sLock = (text: string) => `<div class="e-lockb"><p>${text}</p><button class="e-cta sm" data-plus>${ic('lock', 16)}See Wingtale Plus</button></div>`
function sListHtml() {
  return `<div class="e-lhead"><b id="sln"></b><button id="slsort"></button></div><label class="e-find box">${ic('search', 18)}<input id="slq" type="search" placeholder="Flight, aircraft or place" aria-label="Search these cases" autocomplete="off" enterkeyhint="search"></label><div class="e-mapbtn"><button class="e-cta" id="slmap">${ic('map', 18)}<span id="slmapt"></span>${ARROW}</button></div><div id="slrows"></div>`
}
function wireList(list: Row[], label: string) {
  const q = document.getElementById('slq') as HTMLInputElement; q.value = sst.q
  const fillL = () => {
    const terms = qTerms(sst.q)
    const L = (terms.length ? list.filter(r => qMatch(r, terms)) : list.slice()).sort(sst.sort === 'k' ? (a, b) => (b[I.fat] || 0) - (a[I.fat] || 0) || (b[I.date] || '').localeCompare(a[I.date] || '') : (a, b) => (b[I.date] || '').localeCompare(a[I.date] || ''))
    document.getElementById('sln')!.textContent = `${num(L.length)} ${L.length === 1 ? 'case' : 'cases'}`
    document.getElementById('slsort')!.innerHTML = `${sst.sort === 'k' ? 'Most killed' : 'Newest first'}${DOWN}`
    document.getElementById('slrows')!.innerHTML = L.length ? L.slice(0, sst.shown).map(r => eRow(r)).join('') + (L.length > sst.shown ? '<button class="more" id="slmore">Show more</button>' : '') : (sst.q ? '<div class="e-empty"><b>No case matches</b><p>Try fewer words.</p></div>' : '<div class="e-empty"><b>No cases with these filters</b><p>Change the years or the flights above.</p></div>')
    const m = document.getElementById('slmore'); if (m) m.onclick = () => { sst.shown += 60; fillL() }
    const onMap = L.filter(r => r[I.lat] != null).length
    const mb = document.getElementById('slmap') as HTMLButtonElement; mb.classList.toggle('hidden', !onMap)
    document.getElementById('slmapt')!.textContent = `Show ${onMap === 1 ? 'this case' : `these ${num(onMap)}`} on the map`
    mb.onclick = () => showOnMap(L, label + (sst.q ? `, search ${sst.q}` : ''))
  }
  q.oninput = () => { sst.q = q.value.trim(); sst.shown = 30; fillL() }
  q.onkeydown = e => { if (e.key === 'Enter') q.blur() }
  document.getElementById('slsort')!.onclick = () => { sst.sort = sst.sort === 'k' ? 'n' : 'k'; fillL() }
  fillL()
}
const sScroll = new Map<string, number>()
let tapNav = false, prevHash = ''
document.addEventListener('click', e => { if ((e.target as HTMLElement).closest('a[href^="#"]')) tapNav = true }, true)
function renderStats(h: string) {
  const v = document.getElementById('statsview')!
  const p = h.split('/'), sub = p[1] || '', arg = p.slice(2).join('/')
  if (v.dataset.k !== h) { if (v.dataset.k != null) sScroll.set(v.dataset.k, v.scrollTop); sst.q = ''; sst.shown = 30; if (sub !== 'types' && sub !== 'type') sst.tq = '' }
  const fresh = v.dataset.k !== h; v.dataset.k = h
  const re = () => renderStats(h)
  const fin = () => { wireFilters(re); v.querySelectorAll<HTMLElement>('[data-plus]').forEach(b => b.onclick = e => { e.preventDefault(); openPaywall() }); if (fresh) v.scrollTop = tapNav ? 0 : sScroll.get(h) || 0; tapNav = false
    const bk = v.querySelector<HTMLAnchorElement>('.e-back'); if (bk) bk.onclick = e => { e.preventDefault(); const to = bk.getAttribute('href')!.slice(1); if (inApp > 0 && prevHash === to) history.back(); else location.replace('#' + to) } }
  const year = new Date().getFullYear()

  if (!sub) {
    const B = sBase(), rep = B.filter(r => !r[I.nr])
    const lc = LENSES.map(([id]) => rep.filter(r => r[I.lens] === id).length), li = lc.indexOf(Math.max(...lc))
    const pc = PHO.map(k => rep.filter(r => r[I.ph] === k).length), pm = Math.max(1, ...pc), pi = pc.indexOf(pm), ps = pc.reduce((a, b) => a + b, 0)
    const fams = typeList(B)
    const ys: number[] = []; for (let y = 1990; y <= YMAX; y++) ys.push(0)
    for (const r of B) if (r[I.inj] === 3) { const y = yearOf(r); if (y >= 1990 && y <= YMAX) ys[y - 1990]++ }
    const ym = Math.max(1, ...ys), ly = Math.min(year - 1, YMAX)
    const dead = B.slice().sort((a, b) => (b[I.fat] || 0) - (a[I.fat] || 0)).slice(0, 8)
    const code = load<string>('wt-icao', '')
    const row = (n: number, href: string, name: string, sub: string, mc: string, fig: string | number, cap: string, lock = false) => `<a class="e-irow" href="#stats/${href}"><span class="no">${String(n).padStart(2, '0')}</span><span class="nm"><b><span>${name}</span>${lock && PLUS_LIVE && !plus ? `<span class="lko">${ic('lock', 13)}</span>` : ''}</b><i>${sub}</i></span><span class="mc ${mc.split('|')[0]}" aria-hidden="true">${mc.split('|')[1]}</span><span class="fig"><b>${fig}</b><i>${cap}</i></span>${ic('chev', 16)}</a>`
    v.innerHTML = `<div class="page ed e-st e-home"><div class="e-hrow"><h1>Stats</h1><div class="e-seg" role="group" aria-label="Flights"><button id="shA" class="${sst.air ? 'on' : ''}">Airlines</button><button id="shB" class="${sst.air ? '' : 'on'}">All flights</button></div></div>
      <div class="e-hero"><b>${num(B.length)}</b><span>${sst.air ? 'airline and charter accidents and serious incidents since 1990' : 'accidents and serious incidents in all kinds of flying since 1990'}</span></div>
      ${sCells([[num(B.filter(r => r[I.inj] === 3).length), 'were fatal'], [num(B.reduce((n, r) => n + (r[I.fat] || 0), 0)), 'people killed'], [new Set(B.map(r => r[I.cc]).filter(Boolean)).size, 'countries']])}
      <div class="e-ihead"><span class="e-kick">Index</span><span>Pick a topic${PLUS_LIVE && !plus ? `, <span class="lko">${ic('lock', 12)}</span> needs Wingtale Plus` : ''}</span></div>
      ${row(1, 'causes', 'Causes', 'Eight causes, ranked', 'strip|' + LENSES.map(([id], k) => `<i style="flex:${lc[k]};background:${LCOL[id]}"></i>`).join(''), num(lc[li]), 'top cause').replace('Eight causes, ranked', LENSES[li][1] + ' leads')}
      ${row(2, 'phase', 'Phase of flight', 'Ground to landing', 'bars|' + pc.map((n, k) => `<i class="${k === pi ? 'hi' : ''}" style="height:${Math.max(6, n * 100 / pm)}%"></i>`).join(''), pct(pm, ps), PHN[PHO[pi]].toLowerCase(), true)}
      ${row(3, 'types', 'Aircraft types', 'Cases per type family', 'lines|' + fams.slice(0, 3).map(f => `<i style="width:${f[1].length * 100 / fams[0][1].length}%"></i>`).join(''), fams.length, 'type families', true)}
      ${row(4, 'years', 'Years', 'Fatal accidents', 'bars thin|' + ys.map(n => `<i style="height:${Math.max(4, n * 100 / ym)}%"></i>`).join(''), YMAX - 1989, 'years of data', true)}
      ${row(5, 'deadliest', 'Deadliest', 'The 25 deadliest', 'bars|' + dead.map((r, k) => `<i class="${k ? '' : 'hi'}" style="height:${Math.max(6, (r[I.fat] || 0) * 100 / (dead[0][I.fat] || 1))}%"></i>`).join(''), dead[0]?.[I.fat] || 0, `killed, ${dead[0] ? yearOf(dead[0]) : ''}`)}
      ${row(6, 'airfield', 'Near an airfield', 'Within 40 km of a code', 'ring|<svg width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="11.5" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="13" cy="13" r="2" fill="#FF4F00"/><circle cx="8" cy="9" r="1.3" fill="currentColor"/><circle cx="17" cy="7" r="1.3" fill="currentColor"/><circle cx="18" cy="17" r="1.3" fill="currentColor"/><circle cx="9" cy="18" r="1.3" fill="currentColor"/></svg>', '40 km', code ? `around ${esc(code)}` : 'all flights', true)}
      <p class="e-note">All numbers are counted from the cases on the map.</p></div>`
    document.getElementById('shA')!.onclick = () => { sst.air = true; store('wt-st-air', true); re() }
    document.getElementById('shB')!.onclick = () => { sst.air = false; store('wt-st-air', false); re() }
    fin(); return
  }

  if (sub === 'causes') {
    const all = sBase({ rep: true }), B = sBase({ rep: true, years: true, fatal: true })
    const rs = LENSES.map(([id, l, d]) => { const L = B.filter(r => r[I.lens] === id); return { id, l, d, n: L.length, f: L.filter(r => r[I.inj] === 3).length } }).sort((a, b) => b.n - a.n)
    const mx = Math.max(1, ...rs.map(x => x.n)), none = B.filter(r => !r[I.lens]).length
    v.innerHTML = sPage(['stats', 'Stats'], '01 Causes', 'What went wrong', '', sFilters({ years: true, fatal: true }) + sRes(B.length, all.length, 'cases with a report')
      + `<div class="e-thead"><span>Cause</span><span class="r1">Cases</span><span class="r2">Fatal</span></div>`
      + rs.map((x, k) => `<a class="e-crow" href="#stats/cause/${x.id}"><span class="no">${k + 1}</span><span class="cn"><b><em style="background:${LCOL[x.id]}"></em>${x.l}</b><i>${x.d}</i></span><span class="cc">${num(x.n)}</span><span class="cf">${pct(x.f, x.n) || '0%'}</span>${ic('chev', 16)}<span class="cbar"><span style="width:${x.n * 100 / mx}%;background:${LCOL[x.id]}55"><span style="width:${x.n ? x.f * 100 / x.n : 0}%;background:${LCOL[x.id]}"></span></span></span></a>`).join('')
      + `<p class="e-note">The bar shows all cases. The solid part shows the fatal ones. ${num(none)} more cases fit none of the eight causes.</p>`)
    fin(); return
  }
  if (sub === 'cause') {
    const L0 = LENSES.find(x => String(x[0]) === arg); if (!L0) { location.replace('#stats/causes'); return }
    const B = sBase({ rep: true, years: true, fatal: true }).filter(r => r[I.lens] === L0[0])
    const all8 = sBase({ rep: true, years: true, fatal: true })
    const rank = LENSES.map(([id]) => [id, all8.filter(r => r[I.lens] === id).length]).sort((a, b) => b[1] - a[1]).findIndex(x => x[0] === L0[0]) + 1
    const pc = PHO.map(k => B.filter(r => r[I.ph] === k).length), pm = Math.max(1, ...pc), ps = pc.reduce((a, b) => a + b, 0)
    v.innerHTML = sPage(['stats/causes', 'Causes'], `<em class="kd" style="background:${LCOL[L0[0]]}"></em>Cause ${rank} of 8`, L0[1], L0[2], sFilters({ years: true, fatal: true })
      + sCells([[num(B.length), 'cases'], [pct(B.filter(r => r[I.inj] === 3).length, B.length) || '0%', 'fatal'], [num(B.reduce((n, r) => n + (r[I.fat] || 0), 0)), 'people killed']], 'k3')
      + (ps ? `<div class="e-sech"><span class="e-kick">When it happens</span><span>${num(ps)} cases with a known phase</span></div><div class="e-pb">${pc.map((n, k) => `<div><b>${Math.round(n * 100 / ps)}%</b><i style="height:${n * 60 / pm}px;background:${n === pm ? LCOL[L0[0]] : 'var(--bar)'}"></i><span>${PHS[PHO[k]]}</span></div>`).join('')}</div>` : '')
      + sListHtml())
    wireList(B, `${L0[1]}, ${sLabel({ years: true, fatal: true })}`); fin(); return
  }
  if (sub === 'phase' && !arg) {
    const all = sBase({ rep: true }), B = sBase({ rep: true, years: true, fatal: true })
    const rs = PHO.map(k => { const L = B.filter(r => r[I.ph] === k); return { k, n: L.length, f: L.filter(r => r[I.inj] === 3).length } })
    const mx = Math.max(1, ...rs.map(x => x.n)), none = B.filter(r => !r[I.ph]).length
    const openP = !PLUS_LIVE || plus
    v.innerHTML = sPage(['stats', 'Stats'], `02 Phase of flight${lockTag()}`, 'When it happens', '', sFilters({ years: true, fatal: true }) + sRes(B.length, all.length, 'cases with a report')
      + `<div class="e-thead"><span>Phase</span><span class="r1">Cases</span><span class="r2">Fatal</span></div>`
      + (openP ? rs : rs.slice(0, 2)).map((x, k) => `<a class="e-crow" href="#stats/phase/${x.k}"><span class="no">${k + 1}</span><span class="cn"><b>${PHN[x.k]}</b></span><span class="cc">${num(x.n)}</span><span class="cf">${pct(x.f, x.n) || '0%'}</span>${ic('chev', 16)}<span class="cbar"><span style="width:${x.n * 100 / mx}%;background:var(--bar)"><span style="width:${x.n ? x.f * 100 / x.n : 0}%;background:var(--ink)"></span></span></span></a>`).join('')
      + (openP ? `<p class="e-note">The bar shows all cases. The dark part shows the fatal ones. For ${num(none)} cases the report names no phase.</p>` : sLock('<b>The other five phases are part of Wingtale Plus.</b> Each phase opens its own page with causes and every case.')))
    if (!openP) v.querySelectorAll<HTMLAnchorElement>('.e-crow').forEach(a => a.setAttribute('data-plus', ''))
    fin(); return
  }
  if (sub === 'phase') {
    const k = +arg; if (!PHN[k]) { location.replace('#stats/phase'); return }
    const B = sBase({ rep: true, years: true, fatal: true }).filter(r => r[I.ph] === k)
    if (PLUS_LIVE && !plus) { v.innerHTML = sPage(['stats/phase', 'Phase of flight'], `Phase ${k} of 7${lockTag()}`, PHN[k], '', sCells([[num(B.length), 'cases'], [ic('lock', 18), 'fatal'], [ic('lock', 18), 'people killed']], 'k3') + sLock(`<b>This page is part of Wingtale Plus.</b> It shows what went wrong in this phase and lists all ${num(B.length)} cases.`)); fin(); return }
    v.innerHTML = sPage(['stats/phase', 'Phase of flight'], `Phase ${k} of 7`, PHN[k], '', sFilters({ years: true, fatal: true })
      + sCells([[num(B.length), 'cases'], [pct(B.filter(r => r[I.inj] === 3).length, B.length) || '0%', 'fatal'], [num(B.reduce((n, r) => n + (r[I.fat] || 0), 0)), 'people killed']], 'k3')
      + (B.length ? `<div class="e-sech"><span class="e-kick">What went wrong</span><span>Cases per cause</span></div>${lensBars(B)}` : '') + sListHtml())
    wireList(B, `${PHN[k]}, ${sLabel({ years: true, fatal: true })}`); fin(); return
  }
  const freeTypes = () => new Set([...typeList(sBase()).slice(0, 5), ...typeList(sBase({ years: true })).slice(0, 5)].map(x => x[0]))
  if (sub === 'types') {
    const fams = typeList(sBase({ years: true })), mx = fams[0]?.[1].length || 1
    const open = !PLUS_LIVE || plus
    const draw = () => {
      const t = fold(sst.tq), L = fams.map((f, k) => [f, k] as const).filter(([f]) => !t || fold(f[0]).includes(t))
      const shown = open || t ? L : L.slice(0, 5)
      document.getElementById('strows')!.innerHTML = (shown.length ? shown.map(([f, k]) => { const ok = open || k < 5; return `<a class="e-trow" href="#stats/type/${encodeURIComponent(f[0])}"${ok ? '' : ' data-plus'}><span class="no">${k + 1}</span><span class="tn">${esc(f[0])}</span><span class="tb"><i style="width:${f[1].length * 100 / mx}%"></i></span><span class="cc">${num(f[1].length)}</span>${ok ? ic('chev', 16) : `<span class="lko">${ic('lock', 14)}</span>`}</a>` }).join('') : `<div class="e-empty"><b>No type family matches</b><p>Only the ${fams.length} families with ten or more cases are listed.</p></div>`)
        + (!open && !t && fams.length > 5 ? sLock(`<b>Ranks 6 to ${fams.length} are part of Wingtale Plus.</b> Each type opens its own page with causes and every case.`) : '')
      document.querySelectorAll<HTMLElement>('#strows [data-plus]').forEach(b => b.onclick = e => { e.preventDefault(); openPaywall() })
    }
    v.innerHTML = sPage(['stats', 'Stats'], `03 Aircraft types${lockTag()}`, 'Aircraft types', '', sFilters({ years: true })
      + `<label class="e-find box">${ic('search', 18)}<input id="stq2" type="search" placeholder="Search ${fams.length} type families" aria-label="Search type families" autocomplete="off" enterkeyhint="search"></label>
      <p class="e-caveat">This is a count. It says nothing about how safe a type is. Aircraft that fly a lot show up a lot.</p>
      <div class="e-thead"><span>Type family</span><span class="r0">Cases</span></div><div id="strows"></div>
      <p class="e-note">${num(fams.reduce((n, f) => n + f[1].length, 0))} of the ${num(sBase({ years: true, rep: true }).length)} cases with a report could be matched to a type family.</p>`)
    const q = document.getElementById('stq2') as HTMLInputElement; q.value = sst.tq
    q.oninput = () => { sst.tq = q.value.trim(); draw() }; q.onkeydown = e => { if (e.key === 'Enter') q.blur() }
    draw(); fin(); return
  }
  if (sub === 'type') {
    const B = sBase({ years: true }).filter(r => !r[I.nr] && famR(r) === arg)
    if (!rows.some(r => famR(r) === arg)) { location.replace('#stats/types'); return }
    const ok = !PLUS_LIVE || plus || freeTypes().has(arg)
    v.innerHTML = sPage(['stats/types', 'Aircraft types'], `Aircraft type${ok ? '' : lockTag()}`, esc(arg), 'Accidents and incidents involving this type family.', sFilters({ years: true })
      + sCells([[num(B.length), 'cases'], [ok ? pct(B.filter(r => r[I.inj] === 3).length, B.length) || '0%' : ic('lock', 18), 'fatal'], [ok ? num(B.reduce((n, r) => n + (r[I.fat] || 0), 0)) : ic('lock', 18), 'people killed']], 'k3')
      + (ok ? (B.length ? `<div class="e-sech"><span class="e-kick">What went wrong</span><span>Cases per cause</span></div>${lensBars(B)}` : '') + sListHtml()
        : sLock(`<b>This type page is part of Wingtale Plus.</b> It shows what went wrong with the ${esc(arg)} and lists all ${num(B.length)} cases.`)))
    if (ok) { store('wt-fam', arg); wireList(B, `${arg}, ${sLabel({ years: true })}`) }
    fin(); return
  }
  if (sub === 'years') {
    const B = sBase().filter(r => r[I.inj] === 3)
    const ys: Row[][] = []; for (let y = 1990; y <= YMAX; y++) ys.push([])
    for (const r of B) { const y = yearOf(r); if (y >= 1990 && y <= YMAX) ys[y - 1990].push(r) }
    const mx = Math.max(1, ...ys.map(x => x.length))
    if (!sst.year || sst.year > YMAX) sst.year = Math.min(year - 1, YMAX)
    const sel = sst.year, L = ys[sel - 1990].slice().sort((a, b) => (b[I.fat] || 0) - (a[I.fat] || 0)), killed = L.reduce((n, r) => n + (r[I.fat] || 0), 0)
    const tagged = L.filter(r => TAGS[r[I.id]] && /not an accident/.test(TAGS[r[I.id]])), tk = tagged.reduce((n, r) => n + (r[I.fat] || 0), 0)
    const pk = ys.findIndex(x => x.length === mx) + 1990
    const openY = !PLUS_LIVE || plus
    v.innerHTML = sPage(['stats', 'Stats'], `04 Years${lockTag()}`, 'Fatal accidents per year', '', sFilters({ fixed: ['Counted', 'Fatal accidents'] })
      + `<div class="e-ycap"><span>${mx} in ${pk}</span><span>${openY ? 'Tap a bar to pick a year' : ''}</span></div>
      <div class="e-ych" id="ych">${ys.map((x, k) => `<button data-y="${k + 1990}" class="${k + 1990 === sel ? 'on' : ''}" style="--h:${x.length / mx}" aria-label="${k + 1990}, ${x.length} fatal accidents"><i></i></button>`).join('')}</div>
      <div class="e-yax">${ys.map((_, k) => `<span>${(k + 1990) % 10 === 0 ? k + 1990 : ''}</span>`).join('')}</div>
      ${openY ? '' : sLock('<b>The years are part of Wingtale Plus.</b> Pick any year to see its numbers and every fatal accident of that year.') + '<i id="ycut"></i>'}
      <div class="e-read"><button class="e-step" id="yprev" aria-label="Year before"${sel <= 1990 ? ' disabled' : ''}>${ic('back', 16)}</button><b>${sel}</b>${sCells([[L.length, 'fatal accidents'], [num(killed), 'people killed']], 'k2')}<button class="e-step" id="ynext" aria-label="Year after"${sel >= YMAX ? ' disabled' : ''}>${ic('chev', 16)}</button></div>
      <p class="e-note tight">${tk ? `${num(tk)} of the ${num(killed)} died in ${tagged.length === 1 ? 'an event that was not an accident' : 'events that were not accidents'}. ` : ''}Only fatal accidents are drawn, because cases without injuries are incomplete before 1996.${sst.air ? '' : ' Light aircraft are covered in full from 2008.'} The last two years are not complete yet, many reports are still being written.</p>
      <div class="e-lhead"><b>The ${L.length} fatal ${L.length === 1 ? 'accident' : 'accidents'} of ${sel}</b>${L.length ? `<button class="e-link" id="ymap">Show on the map ${ARROW}</button>` : ''}</div>
      ${L.slice(0, sst.shown).map(r => eRow(r)).join('')}${L.length > sst.shown ? '<button class="more" id="ymore">Show more</button>' : ''}`)
    if (!openY) { let n = document.getElementById('ycut')!.nextSibling; while (n) { const x = n.nextSibling; n.remove(); n = x }
      v.querySelectorAll<HTMLButtonElement>('#ych button').forEach(b => { b.classList.remove('on'); b.onclick = () => openPaywall() }); fin(); return }
    const pick = (y: number) => { sst.year = Math.max(1990, Math.min(YMAX, y)); sst.shown = 30; buzz(); re() }
    document.querySelectorAll<HTMLButtonElement>('#ych button').forEach(b => b.onclick = () => pick(+b.dataset.y!))
    document.getElementById('yprev')!.onclick = () => pick(sel - 1); document.getElementById('ynext')!.onclick = () => pick(sel + 1)
    const ym = document.getElementById('ymap'); if (ym) ym.onclick = () => showOnMap(L, `Fatal accidents of ${sel}, ${sLabel({})}`)
    const mo = document.getElementById('ymore'); if (mo) mo.onclick = () => { sst.shown += 60; re() }
    fin(); return
  }
  if (sub === 'deadliest') {
    const L = sBase({ years: true }).filter(r => r[I.fat]).sort((a, b) => b[I.fat] - a[I.fat]).slice(0, 25)
    v.innerHTML = sPage(['stats', 'Stats'], '05 Deadliest', 'The 25 deadliest accidents', 'Ranked by people killed, on board and on the ground.', sFilters({ years: true })
      + `<div class="e-lhead"><b>${L.length} cases</b>${L.length ? `<button class="e-link" id="dmap">Show on the map ${ARROW}</button>` : ''}</div>${L.map((r, k) => eRow(r, { rank: k + 1 })).join('')}
      <p class="e-note">Shootdowns, bombings and hijackings are listed and labelled. They were not accidents.</p>`)
    const dm = document.getElementById('dmap'); if (dm) dm.onclick = () => showOnMap(L, `The 25 deadliest, ${sLabel({ years: true })}`)
    fin(); return
  }
  if (sub === 'airfield') {
    const open = !PLUS_LIVE || plus
    v.innerHTML = sPage(['stats', 'Stats'], `06 Near an airfield${lockTag()}`, 'Near an airfield', 'Every accident within 40 km of an airfield, all kinds of flying.',
      `<div class="e-ap"><label class="e-find box">${ic('search', 18)}<input id="icao" maxlength="4" placeholder="ICAO code like LSZB" aria-label="ICAO code of an airfield" autocapitalize="characters" autocomplete="off" enterkeyhint="search" value="${esc(load<string>('wt-icao', ''))}"></label><button class="e-cta sm" id="icaogo">Show</button></div><div id="apout" aria-live="polite"></div>`)
    const apGo = async () => {
      const code = (document.getElementById('icao') as HTMLInputElement).value.trim().toUpperCase(); const o = document.getElementById('apout')!
      if (code.length < 3) { o.innerHTML = '<p class="e-note">Enter the four letter ICAO code, for example LSZH for Zurich.</p>'; return }
      if (!airports) { o.innerHTML = '<p class="e-note">Loading airfields</p>'; try { airports = await (await fetch(`${BASE}data/airports.json`)).json() } catch { o.innerHTML = '<p class="e-note">The airfield list could not be loaded. Check your connection.</p>'; return } }
      const ap = airports!.find(a => a[0] === code) || airports!.find(a => code.length === 3 && a[4] === code)
      if (!ap) { o.innerHTML = `<p class="e-note">No airfield has the code ${esc(code)}. Try the four letter ICAO code, for example LSZH for Zurich.</p>`; return }
      store('wt-icao', ap[0])
      const near = rows.filter(r => r[I.lat] != null).map(r => [r, km(ap[2], ap[3], r[I.lat], r[I.lng])] as [Row, number]).filter(x => x[1] <= 40).sort((a, b) => a[1] - b[1])
      const nf = near.filter(x => x[0][I.inj] === 3).length
      const L = near.map(x => x[0]), dist = (d: number) => d < 1 ? 'At the airfield' : d.toFixed(0) + ' km away'
      const shown = open ? near.slice(0, sst.shown) : near.slice(0, 3)
      o.innerHTML = `<div class="e-sech first"><span class="e-kick">${esc(ap[0])}</span><span>${esc(ap[1].replace(/\s*[–—]\s*/g, ' '))}</span></div>`
        + sCells([[num(L.length), L.length === 1 ? 'accident within 40 km' : 'accidents within 40 km'], [num(nf), nf === 1 ? 'was fatal' : 'were fatal'], [num(L.reduce((n, r) => n + (r[I.fat] || 0), 0)), 'people killed']], 'k3')
        + (L.length ? (open ? `<div class="e-sech"><span class="e-kick">What went wrong</span><span>Cases per cause</span></div>${lensBars(L.filter(r => !r[I.nr]))}` : '')
          + `<div class="e-lhead"><b>${open ? `${num(L.length)} ${L.length === 1 ? 'case' : 'cases'}` : L.length >= 3 ? 'The three nearest' : L.length === 2 ? 'The two nearest' : 'The nearest'}</b>${open ? `<button class="e-link" id="apmap">Show on the map ${ARROW}</button>` : '<span>Nearest first</span>'}</div>`
          + shown.map(([r, d]) => eRow(r, { pre: dist(d) })).join('')
          + (open ? (near.length > sst.shown ? '<button class="more" id="apmore">Show more</button>' : '') : L.length > 3 ? sLock(`<b>${num(L.length - 3)} more cases are part of Wingtale Plus,</b> with the causes around ${esc(ap[0])} and all of them on the map.`) : '')
          : '<div class="e-empty"><b>Nothing on record here</b><p>No accident within 40 km of this airfield is in Wingtale.</p></div>')
      const b = document.getElementById('apmap'); if (b) b.onclick = () => showOnMap(L, `Within 40 km of ${ap[0]}`)
      const mo = document.getElementById('apmore'); if (mo) mo.onclick = () => { sst.shown += 60; apGo() }
      o.querySelectorAll<HTMLElement>('[data-plus]').forEach(x => x.onclick = () => openPaywall())
    }
    document.getElementById('icaogo')!.onclick = apGo
    ;(document.getElementById('icao') as HTMLInputElement).onkeydown = e => { if (e.key === 'Enter') { (e.target as HTMLInputElement).blur(); apGo() } }
    if (load<string>('wt-icao', '')) apGo()
    fin(); return
  }
  location.replace('#stats')
}

/* ---------- you, stories ---------- */
const DOCS: Record<string, [string, string]> = {
  sources: ['Sources and licences', `<p>Cases come from the final and preliminary reports of the NTSB (USA), SUST (Switzerland), BFU (Germany), SUB (Austria), AAIB (United Kingdom), BEA (France), ATSB (Australia) and other national investigation boards, reused under each country's rules for public information. Summaries and takeaways are written with the help of AI and checked against the report.</p>
    <p>Some accidents have no public report. They are marked and show basic facts from public records. Where a case shows a Public summary, that text comes from Wikipedia under the licence CC BY-SA 4.0.</p>
    <p>The Airbus A350 photo in the introduction is by Gyrostat, Wikimedia Commons, licence CC BY-SA 4.0.</p>
    <p>Aircraft photos come from Wikimedia Commons under free licences. The photographer and the licence are named on each photo. Photos marked Same type or Similar aircraft show a different aircraft of the same or a similar type. Images in the section From the report come from the investigation report itself.</p>
    <p>Map data © OpenStreetMap contributors, served by OpenFreeMap. Airfield positions from OurAirports, public domain.</p>
    <p>Wingtale is built with open source software, including MapLibre GL JS (BSD 3-Clause), Capacitor (MIT) and the typefaces Inter, Inter Tight, JetBrains Mono and Source Serif 4 (SIL Open Font License 1.1).</p>`],
  made: ['How Wingtale is made', `<p>Each case is summarised with the help of AI from the official report and then checked against that report again. The deadliest airline accidents and every full story were checked by hand, one by one.</p>
    <p>Mistakes can still happen, so the official report always has the final word. Every case links to it where it is public. Cases without a public report are marked and carry only the basic facts.</p>
    <p>For private flights in Europe we leave out registrations, ages and flying hours, so that no private person can be identified.</p>
    <p>If something is wrong, use Report a problem at the end of the case. We read every message.</p>`],
  terms: ['Terms of use', `<p>Wingtale is a learning tool about aviation safety. The map, the search and three cases a day are free. It is published by Fivian Digital, Leon Fivian, Keltenweg 20, 4153 Reinach BL, Switzerland. Contact wingtaleapp@gmail.com.</p>
    <p>Wingtale Plus removes the daily limit and opens all full stories and all of Stats. You can buy it as a monthly or yearly subscription or as a one-time purchase. The price is shown before you buy and is charged by Google Play or the Apple App Store. Subscriptions renew automatically for the same period until you cancel, at the latest 24 hours before the current period ends. You cancel in your store account settings. Refunds follow the rules of the store you bought from.</p>
    <p>The content is general information. It does not replace flight training, aircraft manuals, official publications or the investigation reports themselves, and it must not be used to plan or carry out a flight.</p>
    <p>We take care to get the facts right, but we cannot guarantee that every case is complete, current and free of errors. To the extent the law allows, we accept no liability for damage that results from using the app.</p>
    <p>Wingtale is not connected to any investigation authority, airline or manufacturer. Names and marks belong to their owners.</p>
    <p>You may use the app for yourself and share single cases. Copying the database as a whole is not allowed. Photos keep the licence named on them.</p>
    <p>Swiss law applies. The place of jurisdiction is the publisher's place of residence in Switzerland, unless the law gives you another one.</p>`],
}
async function openDoc(k: string, back?: () => void) {
  const sh = document.getElementById('sheet')!
  pwToken++
  let d = DOCS[k]
  if (k === 'privacy') {
    // the privacy text has one source, the page that is also public on the web
    let body = '<p>The privacy policy could not be loaded. You find it at wingtaleapp.com/app/privacy.html</p>'
    try { const t = await (await fetch('./privacy.html')).text(); const m = t.match(/<\/h1>([\s\S]*)<\/main>/); if (m) body = m[1] } catch { /* keep the fallback */ }
    d = ['Privacy policy', body]
  }
  const close = () => { sh.classList.add('hidden'); back?.() }
  sh.innerHTML = `<div class="sheet-in"><div class="head"><h2>${d[0]}</h2><button class="x" id="dcx" aria-label="${back ? 'Back' : 'Close'}">${ic(back ? 'back' : 'close')}</button></div><div class="doc">${d[1]}</div></div>`
  sh.classList.remove('hidden'); document.getElementById('dcx')!.onclick = close; sh.onclick = e => { if (e.target === sh) close() }
}
function renderYou() {
  const ids = [...saved].filter(i => byId.has(i)).reverse()
  const hap = load('wt-haptic', true), nLong = rows.filter(r => r[I.long]).length
  document.getElementById('youview')!.innerHTML = `<div class="page ed"><div class="e-top"><b>You</b><span></span></div>
    <div class="e-sec"><span class="e-kick">Saved cases</span><span>${ids.length}</span></div>
    ${ids.length ? ids.map(i => eRow(byId.get(i)!)).join('')
      : `<div class="e-empty"><b>Nothing saved yet</b><p>Open a case and tap Save to keep it here.</p><a class="e-link" href="#">Open the map ${ARROW}</a></div>`}
    ${!PLUS_LIVE ? '' : plus ? `<div class="e-sec"><span class="e-kick">Wingtale Plus</span><span>Active</span></div><div class="e-empty"><b>You have Wingtale Plus</b><p>Thank you for supporting Wingtale. Every case, every full story and all of Stats are open.</p></div>`
      : `<div class="e-sec"><span class="e-kick">Wingtale Plus</span><span>${limitOn ? `${readsToday().length} of ${FREE_PER_DAY} free cases read today` : 'Optional'}</span></div>
      <div class="e-plus"><div class="big"><b>${nLong}</b><span>full stories, told from<br>start to finish</span></div>
      <div class="two"><div><b>Also in Wingtale Plus</b>No daily limit and all of Stats</div><div><b>Always free</b>The map, the search and ${FREE_PER_DAY} cases a day</div></div>
      <button class="e-cta" id="getplus">See Wingtale Plus ${ARROW}</button></div>`}
    <div class="e-sec"><span class="e-kick">Settings</span></div>
    <div class="e-set"><span>Theme</span><div class="e-sw" role="group" aria-label="Theme"><button id="thL" class="${dark ? '' : 'on'}">Light</button><button id="thD" class="${dark ? 'on' : ''}">Dark</button></div></div>
    ${Capacitor.isNativePlatform() ? `<div class="e-set"><span>Vibration on tap</span><div class="e-sw" role="group" aria-label="Vibration"><button id="hpOn" class="${hap ? 'on' : ''}">On</button><button id="hpOff" class="${hap ? '' : 'on'}">Off</button></div></div>` : ''}
    <div class="e-sec"><span class="e-kick">About Wingtale</span></div>
    <button class="e-lnk" data-doc="made">How Wingtale is made${ic('chev', 18)}</button><button class="e-lnk" data-doc="sources">Sources and licences${ic('chev', 18)}</button><button class="e-lnk" data-doc="terms">Terms of use${ic('chev', 18)}</button><button class="e-lnk" data-doc="privacy">Privacy policy${ic('chev', 18)}</button><a class="e-lnk" href="mailto:wingtaleapp@gmail.com">Contact us${ic('chev', 18)}</a>${Capacitor.isNativePlatform() ? `<a class="e-lnk" href="${STORE_URL}" target="_blank" rel="noopener">Rate Wingtale${ic('chev', 18)}</a>` : ''}<button class="e-lnk" id="reonb">Show the introduction again${ic('chev', 18)}</button>
    ${PLUS_LIVE && plusOn && !plus ? `<button class="e-lnk" id="yrest">Restore purchases${ic('chev', 18)}</button>` : ''}
    <p class="e-ver">Wingtale 2.0 · ${num(rows.length)} cases · Made in Switzerland by Fivian Digital</p></div>`
  document.getElementById('thL')!.onclick = () => { if (dark) { setTheme(false); renderYou() } }
  document.getElementById('thD')!.onclick = () => { if (!dark) { setTheme(true); renderYou() } }
  const on = document.getElementById('hpOn'), off = document.getElementById('hpOff')
  if (on && off) { on.onclick = () => { store('wt-haptic', true); renderYou(); buzz(true) }; off.onclick = () => { store('wt-haptic', false); renderYou() } }
  document.querySelectorAll<HTMLButtonElement>('#youview [data-doc]').forEach(b => b.onclick = () => openDoc(b.dataset.doc!))
  document.getElementById('reonb')!.onclick = () => { if (!document.querySelector('.onb')) onboarding() }
  const gp = document.getElementById('getplus'); if (gp) gp.onclick = () => openPaywall()
  const yr = document.getElementById('yrest'); if (yr) yr.onclick = async () => { hint('Looking for your purchase'); const m = await restorePlus(); hint(m || 'Your purchase is restored.', 5000) }
}
/* ---------- Wingtale Plus ---------- */
// Public RevenueCat SDK keys, made to ship inside the app. With PLUS_LIVE false everything is free and no paywall is shown.
const RC_KEY: Record<string, string> = { android: 'goog_jYqYxKJAAQiDDvUrrGPgOekEfHk', ios: 'appl_MiRLnupPLksfvuYnQBYJqPrsqqL' }
const PLUS_LIVE = true
const plusOn = PLUS_LIVE && Capacitor.isNativePlatform() && !!RC_KEY[Capacitor.getPlatform()]
let plus = load('wt-plus', false)
const FREE_STORIES = new Set(['fr-cc93d9f1bdd6', 'w-cf0fd1cb8d32', 'w-6f2a734c5504'])
const localDay = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5)
let sodCache: [number, Row | null] = [-1, null]
function storyOfDay(): Row | null { const d = localDay(); if (sodCache[0] !== d || !sodCache[1]) { const st = rows.filter(r => r[I.long] && r[I.img]); sodCache = [d, st.length ? st[d % st.length] : null] } return sodCache[1] }
const canRead = (id: string) => !PLUS_LIVE || plus || FREE_STORIES.has(id) || storyOfDay()?.[I.id] === id
/* Free readers open this many different cases a day. Saved cases, the three free stories and the story of the day never count.
   The limit only runs where Plus can be bought, so the web preview stays open. */
const FREE_PER_DAY = 3
const limitOn = plusOn || load('wt-limit-test', false)
const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` }
function readsToday(): string[] { const v = load<{ d: string; ids: string[] }>('wt-reads', { d: '', ids: [] }); return v && v.d === dayKey() && Array.isArray(v.ids) ? v.ids : [] }
const limitFree = (id: string) => saved.has(id) || FREE_STORIES.has(id) || storyOfDay()?.[I.id] === id
function allowCase(id: string) {
  if (!limitOn || plus || limitFree(id)) return true
  const ids = readsToday()
  return ids.includes(id) || ids.length < FREE_PER_DAY
}
/* Rating: the store's own sheet, asked in a calm moment (back from a case), never before the sixth case and the second day,
   at most three times, at least 60 days apart. The stores add their own limits on top. */
type Rev = { n: number; days: string[]; last: number; asks: number }
const revState = (): Rev => { const v = load<Rev>('wt-rev', { n: 0, days: [], last: 0, asks: 0 }); return v && Array.isArray(v.days) ? v : { n: 0, days: [], last: 0, asks: 0 } }
function noteRead() { const v = revState(), d = dayKey(); v.n++; if (!v.days.includes(d)) v.days = [...v.days, d].slice(-10); store('wt-rev', v) }
function maybeAskReview() {
  if (!Capacitor.isNativePlatform()) return
  const v = revState()
  if (v.n < 6 || v.days.length < 2 || v.asks >= 3 || Date.now() - v.last < 60 * 864e5) return
  setTimeout(() => {
    if (location.hash.startsWith('#case/') || document.querySelector('.onb') || !document.getElementById('sheet')!.classList.contains('hidden')) return
    v.last = Date.now(); v.asks++; store('wt-rev', v)
    InAppReview.requestReview().catch(() => {})
  }, 1500)
}
const STORE_URL = Capacitor.getPlatform() === 'ios' ? 'https://apps.apple.com/app/id6768248202?action=write-review' : 'https://play.google.com/store/apps/details?id=com.pilotcasebook.app'
function countRead(id: string) { if (!limitOn || plus || limitFree(id)) return; const ids = readsToday(); if (!ids.includes(id)) store('wt-reads', { d: dayKey(), ids: [...ids, id] }) }
function setPlus(v: boolean) { if (v === plus) return; plus = v; store('wt-plus', v); for (const k of ['storiesview', 'statsview']) { const el = document.getElementById(k); if (el) el.dataset.k = '' } const cv = document.getElementById('caseview')!, top = cv.scrollTop; route(); if (top) setTimeout(() => { cv.scrollTop = top }, 400) }
async function initPlus() {
  if (!plusOn) return
  try {
    if (!rcReady) { await Purchases.configure({ apiKey: RC_KEY[Capacitor.getPlatform()] }); rcReady = true; await Purchases.addCustomerInfoUpdateListener(ci => { const was = plus; setPlus(hasPlus(ci)); if (!was && plus) hint('Wingtale Plus is active.', 5000) }) }
    const { customerInfo } = await Purchases.getCustomerInfo()
    setPlus(hasPlus(customerInfo))
  } catch { /* keep the cached state when the store cannot be reached */ }
}
let pwToken = 0, rcReady = false
const hasPlus = (ci: any) => !!ci?.entitlements?.active?.premium || Object.keys(ci?.entitlements?.active || {}).length > 0
async function restorePlus(): Promise<string> {
  try { if (!rcReady) await initPlus(); const r = await Purchases.restorePurchases(); if (hasPlus(r.customerInfo)) { setPlus(true); return '' } return 'No earlier purchase was found for this store account.' }
  catch { return 'Restoring did not work. Check your connection and try again.' }
}
async function openPaywall(why = '') {
  const sh = document.getElementById('sheet')!
  const tok = ++pwToken
  const nLong = rows.filter(r => r[I.long]).length
  const shut = () => { pwToken++; sh.classList.add('hidden') }
  const foot = `<p class="ls"><button id="pwres">Restore purchases</button><button id="pwterms">Terms</button><button id="pwpriv">Privacy</button></p>`
  const wireFoot = (say: (m: string) => void) => {
    const r = document.getElementById('pwres'); if (r) r.onclick = async () => { r.textContent = 'Looking'; const m = await restorePlus(); if (tok !== pwToken) return; if (!m) { shut(); hint('Your purchase is restored.') } else say(m) }
    const t = document.getElementById('pwterms'); if (t) t.onclick = () => openDoc('terms', () => openPaywall(why))
    const p = document.getElementById('pwpriv'); if (p) p.onclick = () => openDoc('privacy', () => openPaywall(why))
  }
  const fail = (text: string, msg = '') => { frame(`<p class="e-note">${text}</p>${msg ? `<p class="killed" style="margin:12px 0 0;white-space:normal">${esc(msg)}</p>` : ''}<button class="e-cta" id="pwretry">Try again</button>${foot}`); if (tok !== pwToken) return; document.getElementById('pwretry')!.onclick = () => openPaywall(why); wireFoot(m => fail(text, m)) }
  const frame = (body: string) => { if (tok !== pwToken) return; const was = !!sh.querySelector('.e-pw'); sh.innerHTML = `<div class="sheet-in e-pw"${was ? ' style="animation:none"' : ''}><div class="e-top"><span class="e-kick">Wingtale Plus</span><button class="x" id="pwx" aria-label="Close">${ic('close')}</button></div>
    <h2 class="pwh">${why || 'Read as much as you want'}</h2>
    <div class="e-ben"><div><i>${num(rows.length)}</i><span><b>No daily limit</b>Open as many cases as you like</span></div>
      <div><i>${nLong}</i><span><b>All full stories</b>The whole flight with timeline and key findings</span></div>
      <div><i>${ic('stats', 22)}</i><span><b>All of Stats</b>Phases, years, your aircraft type and your airfield</span></div>
      <div><i>${ic('plus', 22)}</i><span><b>New cases are added</b>Recent accidents and new stories come with updates</span></div></div>${body}</div>`
    sh.classList.remove('hidden'); document.getElementById('pwx')!.onclick = shut; sh.onclick = e => { if (e.target === sh) shut() } }
  const demo = !plusOn && load('wt-limit-test', false)   // layout check in a browser, cannot buy anything
  if (!plusOn && !demo) { frame('<p class="e-note">Wingtale Plus is available in the Wingtale app for Android, iPhone and iPad.</p>'); return }
  frame('<p class="e-note">Loading prices</p>')
  let pkgs: any[] = []
  if (demo) pkgs = [['MONTHLY', 1.9, 'CHF 1.90'], ['ANNUAL', 12, 'CHF 12.00'], ['LIFETIME', 19, 'CHF 19.00']].map(([t, p, s]) => ({ packageType: t, product: { price: p, priceString: s, title: '' } }))
  else try { if (!rcReady) await initPlus(); const o = await Purchases.getOfferings(); pkgs = o.current?.availablePackages || [] } catch { /* handled below */ }
  if (tok !== pwToken) return
  if (!pkgs.length) { fail('The store could not be reached. Check your connection and try again.'); return }
  const ORD = ['MONTHLY', 'ANNUAL', 'LIFETIME']
  pkgs.sort((a, b) => (ORD.indexOf(a.packageType) + 9) % 9 - (ORD.indexOf(b.packageType) + 9) % 9)
  let sel = pkgs.findIndex(p => p.packageType === 'ANNUAL'); if (sel < 0) sel = 0
  const per = (p: any) => ({ ANNUAL: 'per year', MONTHLY: 'per month', LIFETIME: 'once, for good', WEEKLY: 'per week' } as Record<string, string>)[p.packageType] || ''
  const name = (p: any) => ({ ANNUAL: 'Yearly', MONTHLY: 'Monthly', LIFETIME: 'Lifetime', WEEKLY: 'Weekly' } as Record<string, string>)[p.packageType] || p.product.title
  const cta = (p: any) => ({ ANNUAL: 'Start yearly plan', MONTHLY: 'Start monthly plan', LIFETIME: 'Buy once' } as Record<string, string>)[p.packageType] || 'Start Wingtale Plus'
  const renew = (p: any) => ({ ANNUAL: 'Renews every year until you cancel in your store account.', MONTHLY: 'Renews every month until you cancel in your store account.', LIFETIME: 'One payment, no subscription. Future updates included.' } as Record<string, string>)[p.packageType] || 'Renews automatically until you cancel in your store account.'
  const mo = pkgs.find(p => p.packageType === 'MONTHLY'), yr = pkgs.find(p => p.packageType === 'ANNUAL')
  const save = mo && yr && mo.product.price > 0 ? Math.round((1 - yr.product.price / (mo.product.price * 12)) * 100) : 0
  const CHECK = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>'
  let busy = false
  const draw = (msg = '') => {
    frame(`<div class="e-plans" role="radiogroup" aria-label="Plan">${pkgs.map((p, i) => `<button class="e-pl${i === sel ? ' on' : ''}" role="radio" aria-checked="${i === sel}" data-i="${i}">${p.packageType === 'ANNUAL' && save >= 5 ? `<span class="sv">Save ${save}%</span>` : ''}<small>${esc(name(p))}<span class="rad">${i === sel ? CHECK : ''}</span></small><b>${esc(p.product.priceString)}</b><span>${esc(per(p))}</span></button>`).join('')}</div>
      ${msg ? `<p class="killed" style="margin:12px 0 0;white-space:normal">${esc(msg)}</p>` : ''}
      <button class="e-cta" id="pwbuy">${cta(pkgs[sel])}</button>
      <p class="ren">${renew(pkgs[sel])}</p>${foot}`)
    if (tok !== pwToken) return
    sh.querySelectorAll<HTMLButtonElement>('.e-plans .e-pl').forEach(b => b.onclick = () => { if (busy) return; sel = +b.dataset.i!; buzz(); draw() })
    document.getElementById('pwbuy')!.onclick = async () => {
      if (busy) return; busy = true
      const b = document.getElementById('pwbuy') as HTMLButtonElement; b.disabled = true; b.textContent = 'Opening the store'
      try { const r = await Purchases.purchasePackage({ aPackage: pkgs[sel] }); if (hasPlus(r.customerInfo)) { shut(); setPlus(true); hint('Welcome to Wingtale Plus. Everything is open now.', 6000); buzz(true) } else { busy = false; draw('The store took the purchase but Plus did not open yet. Tap Restore purchases in a moment.') } }
      catch (e: any) { busy = false; draw(e?.userCancelled || /cancel/i.test(String(e?.message)) ? '' : /pending/i.test(String(e?.code) + String(e?.message)) ? 'Your payment is pending. Plus opens as soon as the store confirms it.' : 'The purchase did not complete. You were not charged.') }
    }
    wireFoot(m => draw(m))
  }
  draw()
}
/* ---------- first launch ---------- */
function onboarding() {
  const el = document.createElement('div'); el.className = 'onb ob'; document.body.appendChild(el)
  let step = 0, pick = filt.sec.size ? 'c' : 'all', stopGlobe: (() => void) | null = null
  const num = (n: number) => n.toLocaleString('en')
  const total = rows.length || 11205, air = rows.filter(r => r[I.sec] === 'c').length || 2992
  const countries = new Set(rows.map(r => r[I.cc]).filter(Boolean)).size || 174, longs = rows.filter(r => r[I.long]).length || 289
  const arrow = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
  const check = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>'
  const T = (n: string, pos = 'center') => `<div style="background-image:url(${BASE}img/${n}.jpg);background-position:${pos}"></div>`
  const done = () => { stopGlobe?.(); if (location.hash.slice(1)) location.hash = ''; store('wt-onb', true); if (pick === 'all') setSec([]); else setSec(['c']); el.classList.add('out'); setTimeout(() => el.remove(), 320); setTimeout(() => hint('Tap a dot to read what happened.', 8000), 700) }
  const frame = (kick: string, h1: string, sub: string, vis: string, cta: string) => `<div class="obin">
    <div class="obtop"><span class="obprog">${step ? `<button class="obback" id="oback" aria-label="Back">${ic('back', 18)}</button>` : ''}<span>${step + 1} of 3</span><span class="segs">${[0, 1, 2].map(k => `<i class="${k <= step ? 'on' : ''}"></i>`).join('')}</span></span>${step < 2 ? '<button class="obskip" id="oskip">Skip</button>' : ''}</div>
    <div class="obhead"><p class="obkick">${kick}</p><h1>${h1}</h1>${sub ? `<p class="obsub">${sub}</p>` : ''}</div>
    <div class="obvis">${vis}</div>
    <button class="obcta" id="onext">${cta}${arrow}</button></div>`
  const draw = () => {
    stopGlobe?.(); stopGlobe = null
    if (step === 0) el.innerHTML = frame('Welcome to Wingtale', 'Tap a dot and read what happened', 'Each dot is a real accident. The text is based on the official investigation report, in plain English.',
      `<div class="obglobe"><canvas id="obglobe"></canvas></div>
       <div class="obnums"><div class="obbig"><b>${num(total)}</b><span>accidents and serious incidents</span></div>
       <div class="obfacts"><div><b>${countries}</b><span>countries</span></div><div><b>1990</b><span>to today</span></div><div><b>${longs}</b><span>full stories</span></div></div></div>`, 'Next')
    if (step === 1) el.innerHTML = frame('How a case reads', 'What you get for each accident', '',
      `<div class="obq">${[['What happened', 'The flight from start to finish'], ['Official cause', 'What the investigators found'], ['What to take from it', 'The lesson for pilots'], ['The original report', 'One tap away']].map(([t, d], k) => `<div><i>${k + 1}</i><span><b>${t}</b><em>${d}</em></span></div>`).join('')}</div>`, 'Next')
    if (step === 2) el.innerHTML = frame('Your map', 'Which flights should the map show?', 'Pick one to start. You can switch any time under Filter.',
      `<div class="obpick" role="radiogroup" aria-label="Flights on the map">
        <button class="obopt${pick === 'c' ? ' on' : ''}" role="radio" aria-checked="${pick === 'c'}" data-k="c"><span class="ph a">${T('onb/jet', '18% 40%')}${T('t/emb120')}${T('t/metro', '50% 60%')}</span><span class="tx"><span class="h">Airlines only<span class="rad">${pick === 'c' ? check : ''}</span></span><span class="n">${num(air)}</span><span class="p">Airliners and charter flights. The crashes that made the news.</span></span></button>
        <button class="obopt${pick === 'all' ? ' on' : ''}" role="radio" aria-checked="${pick === 'all'}" data-k="all"><span class="ph b">${T('t/c172', '50% 55%')}${T('t/ec135')}${T('t/glider', '50% 88%')}${T('t/cub')}${T('t/balloon', '60% 22%')}</span><span class="tx"><span class="h">All flights<span class="rad">${pick === 'all' ? check : ''}</span></span><span class="n">${num(total)}</span><span class="p">Plus small planes, helicopters, gliders and balloons.</span></span></button>
      </div><p class="obcredit">Photos Gyrostat, Eddie Maloney, Biponacci, Md Shaifuzzaman, Matthias Zepper, Luiz82, Felix König, Alexander Novikov. Wikimedia Commons, CC BY and CC BY‑SA.</p>`, 'Open the map')
    const gc = document.getElementById('obglobe') as HTMLCanvasElement | null
    if (gc && (window as any).wtGlobe) stopGlobe = (window as any).wtGlobe(gc, { dark, speed: 8, lon: -35 })
    const nx = document.getElementById('onext')!; nx.onclick = () => { buzz(); if (step === 2) done(); else { step++; draw() } }
    const bk = document.getElementById('oback'); if (bk) bk.onclick = () => { step--; draw() }
    const sk = document.getElementById('oskip'); if (sk) sk.onclick = done
    el.querySelectorAll<HTMLButtonElement>('.obopt').forEach(b => b.onclick = () => { pick = b.dataset.k!; buzz(); draw() })
  }
  draw()
}

/* ---------- routing ---------- */
function route() {
  let h = location.hash.slice(1); try { h = decodeURIComponent(h) } catch { /* keep raw */ }
  if (!h.startsWith('case/')) { caseToken++; mini?.remove(); mini = null }
  if (h.startsWith('learn')) { const p = h.split('/'); location.replace(p[1] === 'lens' && p[2] ? '#stats/cause/' + p[2] : p[1] === 'type' && p[2] ? '#stats/type/' + encodeURIComponent(p.slice(2).join('/')) : '#stats'); return }
  const view = h.startsWith('case/') ? 'case' : h === 'list' ? 'list' : h === 'you' ? 'you' : h === 'stories' ? 'stories' : h === 'stats' || h.startsWith('stats/') ? 'stats' : 'map'
  for (const s of ['listview', 'caseview', 'youview', 'storiesview', 'statsview']) document.getElementById(s)!.classList.toggle('hidden', !s.startsWith(view))
  document.getElementById('mapview')!.classList.toggle('hidden', view !== 'map')
  document.body.classList.toggle('dark', dark)
  if (Capacitor.getPlatform() === 'ios') SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {})
  if (meta) meta.content = dark ? '#0E1116' : '#FFFFFF'
  if (view !== 'map') closeMres()
  document.querySelector('nav.tabs')!.classList.toggle('hidden', view === 'case')
  document.querySelectorAll('nav.tabs a').forEach(a => a.classList.toggle('on', (a as HTMLElement).dataset.t === (view === 'list' ? 'map' : view)))
  if (!rows.length) {
    if (view !== 'map') { const el = document.getElementById((view === 'stories' ? 'stories' : view) + 'view')!; delete el.dataset.built; el.dataset.k = ''
      el.innerHTML = loadFailed ? '<div class="loading">The cases could not be loaded. Check your connection.<br><br><button class="more" onclick="location.reload()">Try again</button></div>' : '<div class="loading">Loading cases</div>' }
    else if (loadFailed) hint('The cases could not be loaded. Check your connection and open the app again.', 9000)
    return }
  if (view === 'list') renderList()
  if (view === 'case') renderCase(h.slice(5))
  if (view === 'you') renderYou()
  if (view === 'stories') renderStories()
  if (view === 'stats') renderStats(h)
  if (view === 'map') { map.resize(); if (selected) pulse() }
}
let inApp = 0
document.addEventListener('click', e => { if ((e.target as HTMLElement).closest('nav.tabs a, .chip, .lchip, .fbtn, .readbtn, .cta, .seg button, .more, .circ, .e-cta, .e-irow, .e-crow, .e-trow, .e-lnk, .e-sw button, .e-seg button, .e-dec button, .e-op, .e-row:not(.still), .e-otd, .peek, .many a, .mres button, .pill, .e-back, .e-backb, .e-link, .obback, .obskip, .sheet .x, #slsort, #csetx, .e-left button, .e-pw .ls button')) buzz() }, true)
window.addEventListener('hashchange', ev => { inApp++; try { prevHash = decodeURIComponent(new URL(ev.oldURL).hash.slice(1)) } catch { prevHash = '' } if (prevHash.startsWith('case/') && !location.hash.startsWith('#case/')) maybeAskReview(); closeFullMap(); const sh = document.getElementById('sheet')!; if (!sh.classList.contains('hidden')) closeSheet(); route() })
if (Capacitor.isNativePlatform()) App.addListener('backButton', () => {
  if (fsMap) { closeFullMap(); return }
  if (document.querySelector('.onb')) { (document.getElementById('oback') || document.getElementById('oskip'))?.click(); return }
  if (document.body.classList.contains('searching')) { const mq = document.getElementById('mq') as HTMLInputElement; mq.value = ''; drawMres(); mq.blur(); return }
  const sh = document.getElementById('sheet')!
  if (!sh.classList.contains('hidden')) { closeSheet(); return }
  if (!location.hash || location.hash === '#') {
    if (selected || !document.getElementById('peek')!.classList.contains('hidden')) { selected = null; peek(null); return }
    if (!document.getElementById('timebar')!.classList.contains('hidden')) { document.getElementById('tclose')!.click(); return }
    if (custom) { clearCustom(); return }
    App.exitApp(); return
  }
  if (inApp > 0) history.back(); else location.hash = ''
})
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return
  const sh = document.getElementById('sheet')!
  if (fsMap) closeFullMap()
  else if (!sh.classList.contains('hidden')) closeSheet()
  else if (!document.getElementById('peek')!.classList.contains('hidden')) { selected = null; peek(null) }
})
{ const sheetEl = document.getElementById('sheet')!
  new MutationObserver(() => sheetEl.setAttribute('aria-label', sheetEl.querySelector('h2')?.textContent || 'Dialog')).observe(sheetEl, { childList: true }) }
const meta = document.querySelector('meta[name=theme-color]') as HTMLMetaElement
document.addEventListener('focusin', e => { if ((e.target as HTMLElement).matches('input')) document.body.classList.add('typing') })
document.addEventListener('focusout', () => document.body.classList.remove('typing'))

document.body.classList.toggle('dark', dark)
const introT0 = performance.now()
function endIntro(then?: () => void) {
  const el = document.getElementById('intro'); if (!el) { then?.(); return }
  setTimeout(() => { then?.(); el.classList.add('out'); buzz(true); setTimeout(() => { el.remove(); (window as any).wtIntroStop?.() }, 380) }, Math.max(0, 2000 - (performance.now() - introT0)))
}
function loadIndex() {
fetch(`${BASE}data/index.json`).then(r => { if (!r.ok) throw new Error(); return r.json() }).then(d => {
  rows = d.rows; countries = d.countries
  rows.forEach((r, k) => { byId.set(r[I.id], r); rowIdx.set(r, k) })
  YMAX = Math.max(...rows.map(yearOf))
  hay = rows.map(r => ' ' + fold([r[I.kw], r[I.title], r[I.place], r[I.ac], r[I.reg], cname(r[I.cc]), r[I.date]?.slice(0, 4)].join(' ')).replace(/[^a-z0-9]+/g, ' '))
  top = rows.map(r => ' ' + fold(r[I.title]).replace(/[^a-z0-9]+/g, ' '))
  kwh = rows.map(r => ' ' + fold(r[I.kw] || '').replace(/[^a-z0-9]+/g, ' '))
  syncBadges()
  endIntro(() => { if (oldUser) { store('wt-onb', true); welcomeBack() } else if (!load('wt-onb', false) && !location.hash.slice(1)) onboarding() })
  if (map.isStyleLoaded()) decorate()
  setupTime()
  exStart()
  setTimeout(route)
}).catch(() => {
  loadFailed = true
  endIntro()
  route()
})
}
loadIndex()
route()
initPlus()
