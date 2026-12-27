// The settings. Everything is saved at once.
import { api, FIREFOX, getCfg, setCfg, applyTheme, isNl, SITES, ADS, OPTIONAL, NAMES, getHist, setHist, RADII, DEFAULTS, clean, getSaved, setSaved, cleanSaved } from '../lib/shared.js';
import { ask, allowed, askAll, everywhere, EVERY } from '../lib/sites.js';
import { cleanWatches, getWatches, setWatches } from '../lib/watch.js';
import { load } from '../lib/places.js';
import { homeOf } from '../lib/check.js';
import { REPO, LATEST } from '../lib/links.js';
import { inside, keep, kept, may, own, replace } from '../lib/folder.js';
import { fetchNew } from '../lib/renew.js';
import { words, eur } from './i18n.js';
import { h, icon, logo, put } from './dom.js';

const app = document.getElementById('app'), version = api.runtime.getManifest().version, TABS = { search: 'look', ads: 'shield', state: 'user', place: 'pin', look: 'eye', history: 'clock', watch: 'bell', app: 'turn', about: 'info' }, ONE = !FIREFOX && typeof showDirectoryPicker === 'function';
let cfg, t, tab = 'search', news = '', msg = {}, folder, busy = false, sure = false, wipe = false, hist = [], open = false, mayGo = new Set(), welcome = location.search === '?welcome';
const save = async (change, quiet) => { cfg = await setCfg(change); t = words(isNl(cfg)); applyTheme(cfg); if (!quiet) draw(); };

const opt = (title, text, ...ctl) => h('.opt', h('div', h('b', title), text ? h('p', text) : null), ctl);
const flip = (k, title, text, off = false) => { const on = cfg[k], o = opt(title, text, h('button.tg', { type: 'button', role: 'switch', id: 'o-' + k, disabled: off, 'aria-checked': String(on), 'aria-label': title, onclick: () => save({ [k]: !on }) }, h('i'))); if (off) o.classList.add('dim'); return o; };
const seg = (k, list, label) => h('.seg', { role: 'group', 'aria-label': label }, list.map(([v, text]) => h('button', { type: 'button', id: `o-${k}-${v}`, 'aria-pressed': String(cfg[k] === v), onclick: () => save({ [k]: v }) }, text)));
const tall = (title, text, ctl) => { const o = opt(title, text, ctl); o.classList.add('tall'); return o; };
const card = (title, text, ...kids) => h('section.card.opts', title ? h('h2', title) : null, text ? h('p', text) : null, kids);
const field = (id, value, fn, more = {}) => h('input', { type: 'text', id, value, spellcheck: false, autocomplete: 'off', onchange: e => fn(e.target.value.trim()), ...more });
const euro = (k, title) => field('o-' + k, cfg[k] ? String(cfg[k]) : '', v => { const n = Math.round(+v.replace(',', '.')); save({ [k]: n > 0 && n <= 1e6 ? n : 0 }); }, { inputMode: 'numeric', placeholder: t.none, 'aria-label': title });
async function site(s) { const on = !cfg.sites[s]; if (on && OPTIONAL.includes(s) && !mayGo.has(s) && !await ask(s)) return; save({ sites: { ...cfg.sites, [s]: on } }); }

// The ad blocker, for one site. A site that FairMark may not go to yet asks you first, right in the click: Firefox does not allow it any later.
async function adSite(s) { const on = !(cfg.adSites[s] && mayGo.has(s)); if (on && !mayGo.has(s) && !await ask(s)) return; await rights(); save({ adSites: { ...cfg.adSites, [s]: on } }); }
async function rights() { open = await everywhere(); const l = await Promise.all(ADS.map(async s => await allowed(s) ? s : '')); mayGo = new Set(l.filter(Boolean)); }

const PAGES = {
  search: () => [card(t.sitesT, t.sitesH, SITES.filter(s => s !== 'pricewatch').map(s => opt(NAMES[s], t.siteH[s], h('button.tg', { type: 'button', role: 'switch', id: 'o-' + s, 'aria-checked': String(cfg.sites[s]), 'aria-label': NAMES[s], onclick: () => site(s) }, h('i')))), h('p.note', t.pwNote)),
    card(null, null, opt(t.anyT, t.anyH, h('button.tg', { type: 'button', role: 'switch', id: 'o-any', 'aria-checked': String(open), 'aria-label': t.anyT, onclick: async () => { open ? await api.permissions.remove({ origins: [EVERY] }).catch(() => {}) : await askAll(); open = await everywhere(); draw(); } }, h('i')))),
    card(null, null, flip('auto', t.auto, t.autoH), flip('all', t.all, t.allH), flip('deep', t.deep, t.deepH), flip('sameKit', t.sameKit, t.sameKitH), flip('noParts', t.noParts, t.noPartsH), flip('maybe', t.maybe, t.maybeH), flip('reserved', t.reserved)),
    card(null, null, opt(t.prices, t.pricesH, h('.two', euro('minPrice', t.minP), h('span.mut', '-'), euro('maxPrice', t.maxP))), opt(t.skip, t.skipH, field('o-skip', cfg.skip, v => save({ skip: v.slice(0, 300) }), { placeholder: t.skipPh, 'aria-label': t.skip })))],
  ads: () => [card(null, null, flip('ads', t.noAds, t.noAdsH), flip('cookies', t.noCookies, t.noCookiesH, !cfg.ads)), card(t.adsOn, null, ADS.map(s => { const on = cfg.adSites[s] && mayGo.has(s), n = s === 'tweakers' ? t.adsTw : NAMES[s], o = opt(n, mayGo.has(s) ? null : t.adsAsk, h('button.tg', { type: 'button', role: 'switch', id: 'o-ads-' + s, disabled: !cfg.ads, 'aria-checked': String(on), 'aria-label': `${t.noAds}: ${n}`, onclick: () => adSite(s) }, h('i'))); if (!cfg.ads) o.classList.add('dim'); return o; }), h('p.note', t.adsNote))],
  state: () => [card(null, null, tall(t.minState, t.minStateH, seg('minState', [[0, t.anyState], ...[1, 2, 3, 4].map(i => [i, t.states[i]])], t.minState))), card(null, null, tall(t.minRating, t.minRatingH, seg('minRating', [[0, t.anyState], ...[3.5, 4, 4.5, 4.8].map(v => [v, String(v).replace('.', isNl(cfg) ? ',' : '.')])], t.minRating)), flip('unknownSeller', t.unknownSeller), flip('warn', t.warn, t.warnH))],
  place: () => { const known = cfg.postcode && homeOf(cfg); return [card(null, null, opt(t.pc, cfg.postcode ? h(known ? 'span.ok' : 'span.no', known ? t.pcOk : t.pcBad) : t.pcH, field('o-postcode', cfg.postcode, v => { const p = v.toUpperCase().replace(/^(\d{4})\s*([A-Z]{2})?$/, (_, a, b) => b ? `${a} ${b}` : a); if (p && !/^\d{4}( [A-Z]{2})?$/.test(p)) { msg.pc = true; draw(); } else { msg.pc = false; save({ postcode: p }); } }, { placeholder: cfg.land === 'be' ? '1000' : '1234 AB', maxLength: 8, 'aria-label': t.pc })), msg.pc ? h('p.sm', { style: 'color:var(--bad);padding-bottom:10px', role: 'alert' }, t.pcBad) : null, opt(t.land, null, seg('land', [['nl', t.nlB], ['be', t.beB]], t.land)), tall(t.radius, t.radiusH, seg('radius', RADII.map(r => [r, r ? `${r} km` : t.noRadius]), t.radius)), flip('sendFar', t.sendFar)), card(null, null, tall(t.get, null, seg('get', [['any', t.anyGet], ['pickup', t.onlyPick], ['send', t.onlySend]], t.get)), flip('addShip', t.addShip, t.addShipH), flip('abroad', t.abroad, t.abroadH))]; },
  look: () => [card(null, null, opt(t.lang, null, seg('lang', [['auto', t.langAuto], ['nl', 'Nederlands'], ['en', 'English']], t.lang)), opt(t.theme, null, seg('theme', [['dark', t.dark], ['light', t.light], ['auto', t.auto2]], t.theme)))],
  app: () => [updates(), card(null, null, opt(t.backup, msg.bk ?? t.backupH, h('.two', h('button.btn', { type: 'button', id: 'o-exp', onclick: exportAll }, t.exp), h('button.btn', { type: 'button', id: 'o-imp', onclick: importAll }, t.imp)))), card(null, null, opt(t.reset, msg.rs ?? t.resetH, h('button.btn', { type: 'button', id: 'o-reset', onclick: async () => { if (!sure) { sure = true; draw(); setTimeout(() => { if (sure) { sure = false; draw(); } }, 4000); return; } sure = false; msg.rs = t.resetOk; await save(structuredClone(DEFAULTS)); } }, sure ? t.sure : t.resetB)))],
  history: () => {
    const all = hist.length > 0 && hist.every(x => picked.has(x.url)), n = hist.filter(x => picked.has(x.url)).length; if (!hist.length) return [card(null, null, flip('history', t.histT, t.histH)), h('section.card', h('p.mut', t.histNo))];
    return [card(null, null, flip('history', t.histT, t.histH)), h('section.card.opts', h('.tools', h('label', tick('o-all', all, () => { picked = new Set(all ? [] : hist.map(x => x.url)); draw(); }), h('span', n ? t.histSel(n) : t.histAll)), h('span.mut', t.histN(hist.length)),
      n && !all ? h('button.btn', { type: 'button', id: 'o-drop', onclick: async () => { const gone = picked; picked = new Set(); hist = await setHist(l => l.filter(y => !gone.has(y.url))); draw(); } }, icon('x'), t.histDrop(n)) : null,
      h('button.btn', { type: 'button', id: 'o-wipe', onclick: async () => { if (!wipe) { wipe = true; draw(); setTimeout(() => { if (wipe) { wipe = false; draw(); } }, 4000); return; } wipe = false; picked = new Set(); hist = await setHist(() => []); draw(); } }, wipe ? t.sure : t.histClear)), hist.map(past))];
  },
  watch: () => [watching()],
  about: () => [h('section.card', h('.hd', logo(), h('h2', `FairMark ${version}`)), h('p.mut', t.aboutP), h('p', { style: 'margin-top:12px;font-weight:600' }, t.madeBy)), h('section.card', h('.hd', h('h2', t.limits)), h('ul.list', t.limitsL.map(x => h('li', x)))), h('section.card', h('p.mut', t.places), h('p', { style: 'margin-top:8px' }, h('a', { href: REPO, target: '_blank', rel: 'noopener noreferrer' }, t.source)))],
};

// ---- What you checked
let picked = new Set(); const tick = (id, on, fn, label) => h('input', { type: 'checkbox', id, checked: on, 'aria-label': label ?? null, onchange: fn });
function past(x) {
  const l = isNl(cfg) ? 'nl-NL' : 'en-GB', when = new Date(x.at).toLocaleString(l, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), v = ['shop'].includes(x.site) ? t.shopK[x.verdict] ?? t.kinds[x.verdict] : t.kinds[x.verdict], tint = { good: 'good', fair: 'fair', shop: 'fair', bid: 'fair', dear: 'dear', odd: 'odd', broken: 'broken' }[x.verdict];
  return h('.past', tick('h-' + hist.indexOf(x), picked.has(x.url), () => { picked.has(x.url) ? picked.delete(x.url) : picked.add(x.url); draw(); }, `${t.histPick}: ${x.title}`), h('div', h('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer' }, x.title), h('p', h('i.dotc.c-' + x.site), [x.site === 'shop' ? x.host : NAMES[x.site], when].filter(Boolean).join(' · '))), h('.p.num', h('b', x.cents != null ? x.coin === 'EUR' ? eur(x.cents) : `${x.coin} ${(x.cents / 100).toFixed(2)}` : x.kind === 'BID' ? t.bidOnly : x.kind === 'FREE' ? t.free : t.noPrice), v && x.verdict !== 'unknown' ? h('small' + (tint ? `.${tint}-t` : ''), v) : null), h('button.btn.bare', { type: 'button', title: t.remove, 'aria-label': `${t.remove}: ${x.title}`, onclick: async () => { hist = await setHist(l => l.filter(y => y.url !== x.url)); draw(); } }, icon('x')));
}
// ---- Updates
function updates() {
  const go = ONE && (news || folder || true) ? opt(news ? t.newV(news) : t.rnT, msg.rn ?? (folder ? t.rnKnown : t.rnFirst), h('button.btn' + (news && folder ? '.go' : ''), { type: 'button', id: 'o-renew', disabled: busy, onclick: () => renew(!(news && folder)) }, folder ? news ? t.rnGo : t.rnOther : t.rnPick)) : opt(news ? t.newV(news) : t.rnT, t.rnHand, h('a.btn', { href: LATEST, target: '_blank', rel: 'noopener noreferrer' }, t.nvGet));
  return card(null, null, opt(t.nvNow(version), msg.nv ?? null, h('button.btn', { type: 'button', id: 'o-look', disabled: busy, onclick: async () => { const r = await api.runtime.sendMessage({ type: 'look' }).catch(() => ({ fail: true })); news = r?.v ?? ''; msg.nv = r?.fail ? t.nvFail : news ? t.newV(news) : t.nvNone; draw(); } }, t.nvLook)), go, ONE && news ? opt(t.nvGet, null, h('a.btn', { href: LATEST, target: '_blank', rel: 'noopener noreferrer' }, t.open)) : null, flip('news', t.news, t.newsH));
}
function watching() {
  const at = (k, label) => h('select', { id: 'o-' + k, 'aria-label': `${t.wsHours}: ${label}`, onchange: e => save({ hours: { ...cfg.hours, [k]: +e.target.value } }) }, Array.from({ length: 24 }, (_, i) => h('option', { value: String(i), selected: cfg.hours[k] === i }, t.hour(i))));
  return card(null, null, flip('watch', t.wsT, t.wsH), opt(t.wsHours, t.wsHoursH, h('.two', at('from', '1'), h('span.mut', '-'), at('to', '2'))));
}
async function pick() { const dir = await inside(await showDirectoryPicker({ mode: 'readwrite', id: 'fairmark' })); if (!dir) throw new Error('wrong'); folder = dir; await keep(dir); }
async function renew(choose) {
  if (busy) return; busy = true; const step = x => { msg.rn = x; draw(); };
  try {
    if (!folder || choose) { await pick(); msg.rn = null; if (!news) return; } else if (!await may(folder)) throw new Error('no'); else if (!await own(folder).catch(() => false)) { folder = undefined; await keep(); throw new Error('wrong'); }
    const v = news; step(t.rnLoad(0)); let p = 0; const files = await fetchNew(v, n => { if (n >= p + 5) { p = n; step(t.rnLoad(n)); } }); step(t.rnPut); await replace(folder, files); await api.storage.local.set({ again: v }); await api.storage.local.remove('news'); step(t.rnDone(v)); setTimeout(() => api.runtime.reload(), 600);
  } catch (e) { msg.rn = e.name === 'AbortError' ? null : t.rnErr[e.message] ?? (e.name === 'NotAllowedError' || e.name === 'SecurityError' ? t.rnErr.no : t.rnErr.other); } finally { busy = false; draw(); }
}
// ---- Backup
async function exportAll() { const data = JSON.stringify({ fairmark: 1, cfg, saved: await getSaved(), watches: await getWatches() }, null, 1), u = URL.createObjectURL(new Blob([data], { type: 'application/json' })), a = h('a', { href: u, download: `fairmark-${new Date().toISOString().slice(0, 10)}.json` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
function importAll() { const i = h('input', { type: 'file', accept: '.json,application/json', onchange: async () => { const f = i.files[0]; if (!f) return; await restore(f); } }); i.click(); }
async function restore(f) { try { if (f.size > 3e6) throw 0; const j = JSON.parse(await f.text()); if (j?.fairmark !== 1 || typeof j.cfg !== 'object') throw 0; const list = cleanSaved(j.saved), eyes = cleanWatches(j.watches); if (eyes.length) await setWatches(old => [...eyes, ...old.filter(o => !eyes.some(x => x.id === o.id || x.term === o.term))]); await setSaved(old => [...list, ...old.filter(o => !list.some(x => x.key === o.key))]); msg.bk = null; const c = clean(j.cfg); for (const s of OPTIONAL) if (c.sites[s] && !await allowed(s)) c.sites[s] = false; await save(c, true); msg.bk = t.impOk; } catch { msg.bk = t.impBad; } draw(); }
// A file dropped on the page works too.
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer?.files?.[0]; if (f && tab === 'app') restore(f); });

function draw() {
  const id = document.activeElement?.id, y = scrollY; document.documentElement.lang = isNl(cfg) ? 'nl' : 'en'; document.title = `FairMark · ${t.settings}`;
  put(app, h('.app', h('nav', h('.brand', logo(), 'FairMark'), Object.entries(TABS).map(([k, i]) => h('button.nav', { type: 'button', id: 'n-' + k, 'aria-current': k === tab ? 'page' : null, onclick: () => { tab = k; msg = {}; history.replaceState(null, '', location.pathname + '#' + k); draw(); scrollTo(0, 0); } }, icon(i), t.tabs[k])), h('p.made', t.madeBy)),
    h('main', welcome && tab === 'place' ? h('section.card', h('.hd', logo(), h('h2', t.welcome)), h('p.mut', t.welcomeP)) : null, h('h1', t.tabs[tab]), PAGES[tab]())));
  if (id) document.getElementById(id)?.focus({ preventScroll: true }); scrollTo(0, y);
}
for (const e of ['onAdded', 'onRemoved']) api.permissions[e]?.addListener(async () => { await rights(); draw(); });
api.storage.onChanged.addListener(async (c, area) => { if (area === 'local' && c.history) { hist = await getHist(); if (tab === 'history') draw(); } if (area !== 'local' || !c.cfg) return; const x = await getCfg(); if (JSON.stringify(x) === JSON.stringify(cfg)) return; cfg = x; t = words(isNl(cfg)); applyTheme(cfg); draw(); });
addEventListener('hashchange', () => { const k = location.hash.slice(1); if (TABS[k] && k !== tab) { tab = k; draw(); } });
(async () => {
  cfg = await getCfg(); t = words(isNl(cfg)); applyTheme(cfg); await load(); hist = await getHist(); await rights(); const k = location.hash.slice(1); if (TABS[k]) tab = k; if (welcome) tab = 'place'; if (ONE) folder = await kept(); news = await api.runtime.sendMessage({ type: 'news' }).catch(() => '') || '';
  if (location.search === '?new') msg.rn = t.rnDone(version); if (location.search) history.replaceState(null, '', location.pathname + location.hash); draw();
})();
