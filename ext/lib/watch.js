// The price watch: products you put in yourself. FairMark looks now and then and tells you when one is cheap enough.
// It only looks on sites that give their results in one page (Marktplaats, and 2dehands if you turned that on): one page per product, at most twice a day.
import { api, getCfg, isNl, link, locked } from './shared.js';
import { WATCHED, direct, allowed, whole, fill } from './sites.js';
import { want, check, homeOf } from './check.js';
import { tooCheap } from './price.js';
import { load } from './places.js';

export const EVERY = [12, 24, 72, 0], PCTS = [10, 15, 20, 30], MOST = 10, HOUR = 36e5;
const text = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', int = v => Number.isFinite(v) && v >= 0 ? Math.round(v) : null, bool = (v, d) => typeof v === 'boolean' ? v : d;
export function cleanWatch(x) {
  if (!x || typeof x !== 'object' || !text(x.term, 120).trim()) return null; const seen = {}; for (const [k, v] of Object.entries(x.seen && typeof x.seen === 'object' ? x.seen : {}).slice(-300)) if (/^[\w:.-]{1,80}$/.test(k) && int(v) != null) seen[k] = int(v);
  return { id: typeof x.id === 'string' && /^[\w-]{4,40}$/.test(x.id) ? x.id : crypto.randomUUID(), term: text(x.term, 120).trim(), on: bool(x.on, true), price: Math.min(int(x.price) ?? 0, 1e8), deal: bool(x.deal, true), pct: PCTS.includes(x.pct) ? x.pct : 15, every: EVERY.includes(x.every) ? x.every : 24, made: int(x.made) ?? Date.now(), last: int(x.last) ?? 0, state: ['ok', 'wall', 'net'].includes(x.state) ? x.state : '',
    low: int(x.low), normal: int(x.normal), n: int(x.n) ?? 0, fresh: int(x.fresh) ?? 0, seen, hist: (Array.isArray(x.hist) ? x.hist : []).filter(h => Array.isArray(h) && int(h[0]) && int(h[1])).map(h => [int(h[0]), int(h[1])]).slice(-60),
    finds: (Array.isArray(x.finds) ? x.finds : []).filter(f => f && link(f.url) && text(f.title, 300)).map(f => ({ key: text(f.key, 80), url: link(f.url), title: text(f.title, 300), site: text(f.site, 20), total: int(f.total) ?? 0, place: text(f.place, 80), km: int(f.km), pct: Number.isFinite(f.pct) ? Math.round(f.pct) : null, hit: !!f.hit, odd: !!f.odd })).slice(0, 5) };
}
export const cleanWatches = l => { const ids = new Set(); return (Array.isArray(l) ? l : []).map(cleanWatch).filter(x => x && !ids.has(x.id) && ids.add(x.id)).slice(0, MOST); };
export const getWatches = async () => cleanWatches((await api.storage.local.get('watches').catch(() => ({}))).watches);
export const setWatches = change => locked(async () => { const l = cleanWatches(change(await getWatches())); await api.storage.local.set({ watches: l }); return l; });

// Is it time? A few minutes too early is fine, otherwise "every day" moves up a bit each day.
export const due = (w, now = Date.now()) => w.on && w.every > 0 && now - w.last >= w.every * HOUR - 10 * 60e3;
export const awake = (c, now = new Date()) => { const h = now.getHours(), { from, to } = c.hours; return from === to || (from < to ? h >= from && h < to : h >= from || h < to); };

// What did it find, and is there something in it that you want to know?
export function judge(w, items, c, home) {
  const r = check({ ad: null, w: want(null, w.term), lists: items, c: { ...c, minPrice: 0, maxPrice: 0, maybe: false }, fresh: null, home }), n = r.v.normal, l = r.keep.filter(x => x.total != null && x.match.level === 'exact' && x.price.kind !== 'BID').sort((a, b) => a.total - b.total);
  // "Good deal" needs something to compare with.
  const enough = !!n && r.used >= 4, line = enough && w.deal ? n.mid * (1 - w.pct / 100) : 0, finds = l.map(x => { const pct = enough ? (1 - x.total / n.mid) * 100 : null; return { key: `${x.site}:${x.id}`, url: x.url, title: x.title, site: x.site, total: x.total, place: x.place, km: x.dist, pct, hit: !(enough && x.total < n.mid * .1) && (w.price > 0 && x.total <= w.price || line > 0 && x.total <= line), odd: enough && tooCheap(x.total, n.mid) }; });
  const news = finds.filter(f => f.hit && !(w.seen[f.key] <= f.total)); return { low: l[0]?.total ?? null, normal: n?.mid ?? null, n: r.used, finds, news };
}
// Looks once. quiet: you are looking at it yourself, so no message is needed.
export async function look(id, { quiet = false } = {}) {
  const w = (await getWatches()).find(x => x.id === id); if (!w) return null; const c = await getCfg(); await load(); let items = []; let state = '', some = false;
  for (const s of WATCHED) if (c.sites[s] && await allowed(s)) { some = true; try { items.push(...await direct(s, w.term)); state = 'ok'; } catch (e) { state ||= e.message === 'wall' ? 'wall' : 'net'; } } if (!some) state = 'net';
  const now = Date.now(); if (state !== 'ok') { await setWatches(l => l.map(x => x.id === id ? { ...x, last: now, state } : x)); return { state, news: [] }; }
  let r = judge(w, items, c, homeOf(c)), news = [];
  // Before it tells you anything, it reads the whole ad: is it really the product, and does it work?
  // Four, and more only as long as the cheapest one has not been read yet.
  const open = f => !items.find(x => `${x.site}:${x.id}` === f.key)?.read; if (c.deep) for (let i = 0; i < 10; i++) { const f = r.news.find(open); if (!f || i > 3 && !open(r.news[0])) break; const x = items.find(x => `${x.site}:${x.id}` === f.key); let a = null, wall = false; try { a = await whole(x); } catch (e) { wall = e.message === 'wall'; } if (wall) break; items = items.map(y => y === x ? fill(y, a) : y); r = judge(w, items, c, homeOf(c)); }
  await setWatches(l => l.map(x => { if (x.id !== id || x.term !== w.term) return x; news = r.news; const seen = { ...x.seen }; for (const f of r.news) { delete seen[f.key]; seen[f.key] = f.total; } return { ...x, last: now, state, low: r.low, normal: r.normal, n: r.n, finds: r.finds, seen, fresh: quiet ? 0 : x.fresh + r.news.length, hist: r.low ? [...x.hist, [now, r.low]] : x.hist }; }));
  if (news.length && !quiet && c.watch) await tell(w, news, r, c).catch(() => {}); await badge(); return { state, news };
}
const eur = (c, nl) => '€ ' + (c / 100).toLocaleString(nl ? 'nl-NL' : 'en-GB', c % 100 ? { minimumFractionDigits: 2 } : {});
export function message(w, news, r, nl) {
  const f = news[0], pct = f.pct >= 1 ? Math.round(f.pct) : 0, where = [f.place, f.km != null ? `${f.km} km` : ''].filter(Boolean).join(', ');
  return { title: `${w.term}: ${eur(f.total, nl)}`, message: [pct ? nl ? `${pct}% onder normaal (${eur(r.normal, nl)})` : `${pct}% below normal (${eur(r.normal, nl)})` : nl ? 'Onder jouw prijs' : 'Below your price', where, f.odd ? nl ? 'Opvallend goedkoop, kijk goed' : 'Very cheap, look closely' : '', news.length > 1 ? nl ? `En nog ${news.length - 1}` : `And ${news.length - 1} more` : ''].filter(Boolean).join('. ') + '.' };
}
const tell = (w, news, r, c) => api.notifications.create('watch:' + news[0].url, { type: 'basic', iconUrl: api.runtime.getURL('icons/128.png'), ...message(w, news, r, isNl(c)) });
export async function badge() { const n = (await getWatches()).reduce((s, w) => s + (w.on ? w.fresh : 0), 0); await api.action.setBadgeBackgroundColor({ color: '#1f9d6b' }).catch(() => {}); await api.action.setBadgeText({ text: n ? String(Math.min(n, 99)) : '' }).catch(() => {}); }
// Called now and then. Never more than three products in one go, and nothing outside the hours you chose.
export async function round() { const c = await getCfg(); if (!c.watch || !awake(c)) return 0; const l = (await getWatches()).filter(w => due(w)).sort((a, b) => a.last - b.last).slice(0, 3); for (const w of l) await look(w.id); return l.length; }
