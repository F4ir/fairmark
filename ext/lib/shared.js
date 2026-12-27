// Settings and storage. Everything stays in this browser.
export const api = globalThis.browser?.runtime ? globalThis.browser : globalThis.chrome;
export const FIREFOX = /^moz-/.test(api?.runtime?.getURL?.('') ?? '');
export const SITES = ['marktplaats', '2dehands', 'tweakers', 'pricewatch', 'ebay', 'usedproducts', 'leapp'];
// Shops with second-hand things. Off until you turn them on, and only then the browser asks if FairMark may go there.
export const SHOPS = ['usedproducts', 'leapp'], OPTIONAL = ['2dehands', ...SHOPS];
// The sites where the ad blocker can work. The Pricewatch is part of Tweakers, so those two go together.
export const ADS = SITES.filter(s => s !== 'pricewatch');
export const NAMES = { marktplaats: 'Marktplaats', '2dehands': '2dehands', tweakers: 'Tweakers', pricewatch: 'Pricewatch', ebay: 'eBay', usedproducts: 'Used Products', leapp: 'Leapp', shop: 'Webshop' };
export const RADII = [0, 5, 10, 15, 25, 50, 75, 100, 150];

export const DEFAULTS = {
  lang: 'auto', theme: 'dark', postcode: '', land: 'nl', radius: 0, sendFar: true,
  sites: { marktplaats: true, '2dehands': false, tweakers: true, pricewatch: true, ebay: true, usedproducts: false, leapp: false }, auto: true, all: true, deep: true, history: true,
  minState: 2, noParts: true, sameKit: true, maybe: false, reserved: false, abroad: true,
  get: 'any', addShip: true, minRating: 0, unknownSeller: true, minPrice: 0, maxPrice: 0, skip: '', warn: true, news: true, watch: true, ads: true, cookies: true, adSites: Object.fromEntries(ADS.map(s => [s, true])), hours: { from: 8, to: 22 },
};
const one = (...a) => v => a.includes(v), bool = v => typeof v === 'boolean', whole = max => v => Number.isInteger(v) && v >= 0 && v <= max;
const CHECK = {
  lang: one('auto', 'nl', 'en'), theme: one('auto', 'dark', 'light'), postcode: v => typeof v === 'string' && /^(\d{4}\s?([A-Za-z]{2})?)?$/.test(v), land: one('nl', 'be'), radius: v => RADII.includes(v), sendFar: bool, auto: bool, all: bool, deep: bool, history: bool,
  minState: one(0, 1, 2, 3, 4), noParts: bool, sameKit: bool, maybe: bool, reserved: bool, abroad: bool, get: one('any', 'pickup', 'send'), addShip: bool, minRating: one(0, 3.5, 4, 4.5, 4.8), unknownSeller: bool, minPrice: whole(1e6), maxPrice: whole(1e6), skip: v => typeof v === 'string' && v.length <= 300, warn: bool, news: bool, watch: bool, ads: bool, cookies: bool, hours: v => !!v && [v.from, v.to].every(h => Number.isInteger(h) && h >= 0 && h <= 23),
};
// Whatever is stored or imported, only what fits gets through.
export function clean(raw) {
  const c = structuredClone(DEFAULTS), r = raw && typeof raw === 'object' ? raw : {}; for (const k in CHECK) if (Object.hasOwn(r, k) && CHECK[k](r[k])) c[k] = k === 'hours' ? { from: r[k].from, to: r[k].to } : r[k];
  for (const s of SITES) if (typeof r.sites?.[s] === 'boolean') c.sites[s] = r.sites[s];
  for (const s of ADS) if (typeof r.adSites?.[s] === 'boolean') c.adSites[s] = r.adSites[s];
  c.sites.pricewatch = true; return c; // Without the price when new there is not much of a verdict, so this one has no switch.
}
export const getCfg = async () => clean((await api.storage.local.get('cfg').catch(() => ({}))).cfg);
// One after the other, also when the window and the background are both busy, so they do not undo each other.
export const locked = fn => navigator.locks.request('fairmark-store', fn);
export const setCfg = change => locked(async () => { const c = clean({ ...await getCfg(), ...change }); await api.storage.local.set({ cfg: c }); return c; });

const text = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', int = v => Number.isFinite(v) ? Math.round(v) : null;
export const link = u => { try { return new URL(u).protocol === 'https:' ? new URL(u).href : ''; } catch { return ''; } };
export const LIMIT = 200;
export function cleanSaved(list) {
  const seen = new Set(); return (Array.isArray(list) ? list : []).filter(x => x && typeof x === 'object' && link(x.url) && text(x.title, 300)).map(x => ({ key: text(x.key, 80) || link(x.url), url: link(x.url), site: text(x.site, 20), title: text(x.title, 300), term: text(x.term, 120), cents: int(x.cents), total: int(x.total), kind: text(x.kind, 10), state: [0, 1, 2, 3, 4].includes(x.state) ? x.state : null, km: int(x.km), place: text(x.place, 80), verdict: text(x.verdict, 12), normal: int(x.normal), fresh: int(x.fresh), rating: Number.isFinite(x.rating) ? x.rating : null, percent: Number.isFinite(x.percent) ? x.percent : null, at: int(x.at) ?? 0, was: (Array.isArray(x.was) ? x.was : []).filter(w => Array.isArray(w) && int(w[0]) && int(w[1]) != null).slice(-20), note: text(x.note, 300) })).filter(x => !seen.has(x.key) && seen.add(x.key)).slice(0, LIMIT);
}
export const getSaved = async () => cleanSaved((await api.storage.local.get('saved').catch(() => ({}))).saved);
export const setSaved = change => locked(async () => { const s = cleanSaved(change(await getSaved())); await api.storage.local.set({ saved: s }); return s; });
// What you checked, newest on top and every page once. Only in this browser: not in the backup, and not from a private window.
export function cleanHist(list) {
  const seen = new Set(); return (Array.isArray(list) ? list : []).filter(x => x && typeof x === 'object' && link(x.url) && text(x.title, 300)).map(x => ({ url: link(x.url), title: text(x.title, 300), site: text(x.site, 20), host: text(x.host, 80), cents: int(x.cents), coin: text(x.coin, 6) || 'EUR', kind: text(x.kind, 10), verdict: text(x.verdict, 12), at: int(x.at) ?? 0 })).filter(x => !seen.has(x.url) && seen.add(x.url)).slice(0, LIMIT);
}
export const getHist = async () => cleanHist((await api.storage.local.get('history').catch(() => ({}))).history);
export const setHist = change => locked(async () => { const s = cleanHist(change(await getHist())); await api.storage.local.set({ history: s }); return s; });
export const isNl = c => c.lang === 'nl' || c.lang === 'auto' && /^nl/i.test(api.i18n?.getUILanguage?.() ?? navigator.language ?? '');
export const applyTheme = c => { document.documentElement.dataset.theme = c.theme === 'auto' ? matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark' : c.theme; };
