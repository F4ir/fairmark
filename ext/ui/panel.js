// The window of FairMark: reads the ad when you click, searches, and shows what it thinks of it.
import { api, getCfg, applyTheme, isNl, NAMES, SITES, getSaved, setSaved, setCfg, LIMIT, link } from '../lib/shared.js';
import { SEARCH, MORE, POLICE, DIRECT, direct, readTab, allowed, ask } from '../lib/sites.js';
import { want, check, homeOf, freshOf, pageOf, PWPAGE, said } from '../lib/check.js';
import { signals, pluses, questions } from '../lib/signals.js';
import { toCents } from '../lib/price.js';
import { getWatches, setWatches, cleanWatch, EVERY, PCTS, MOST, badge } from '../lib/watch.js';
import { load } from '../lib/places.js';
import { insides } from '../lib/model.js';
import { words, eur } from './i18n.js';
import { h, icon, logo, put } from './dom.js';

let cfg, t, S = blank(), view = 'check', picked = new Set(), comparing = false, stop = new AbortController(), run = 0, toast, news = '', openD = new Set(), form = null, glancing = new Set(), fresh = 0;
const app = document.getElementById('app'), tabs = new Map(); // search tabs that FairMark opened: id -> { site, run, term }
function blank() { return { step: 'idle', ad: null, w: null, term: '', lists: {}, st: {}, pw: null, own: null, tab: null, url: '', saved: false }; }
const num = (v, d = 1) => Number.isInteger(v) ? String(v) : v.toFixed(d).replace('.', isNl(cfg) ? ',' : '.');

// ---------- What is on the page?
async function look(id) {
  const me = ++run; stop.abort(); stop = new AbortController(); S = { ...blank(), step: 'busy', tab: id }; view = 'check'; draw();
  const r = await readTab(id); if (me !== run) return;
  if (r.type !== 'ad' && r.type !== 'shop') { S = { ...blank(), step: r.type, tab: id, site: r.site }; return draw(); }
  S.ad = r; S.url = r.url; S.w = want(r); S.term = S.w.term || r.title.slice(0, 60); S.step = 'ready'; S.saved = (await getSaved()).some(x => x.key === keyOf(r)); if (me !== run) return;
  draw(); if (cfg.auto) search();
}
const keyOf = a => a.id ? `${a.site}:${a.id}` : a.url;
function begin(term) { ++run; stop.abort(); stop = new AbortController(); const s = blank(); S = { ...s, step: 'ready', term, w: want(null, term) }; search(); }
function again(term) { term = term.trim().slice(0, 120); if (!term) return; if (S.step !== 'ready') return begin(term); ++run; stop.abort(); stop = new AbortController(); const known = S.ad && term === want(S.ad).term; S = { ...S, term, w: want(S.ad, known ? undefined : term), lists: {}, st: {}, pw: null }; search(); }

// ---------- Searching
async function search() { for (const s of DIRECT) if (cfg.sites[s]) one(s); draw(); }
async function one(site) {
  const me = run; if (!await allowed(site)) { S.st[site] = 'needs'; return draw(); }
  S.st[site] = 'busy'; draw();
  try { const l = await direct(site, S.term, stop.signal); if (me !== run) return; S.lists[site] = l; S.st[site] = 'ok'; } catch (e) { if (me !== run) return; S.st[site] = e.message === 'wall' ? 'wall' : 'net'; } draw();
}
// Tweakers and eBay: a normal tab, in front. It is read when it is ready and you are looking at it.
async function openTab(site, front = true) {
  const me = run, old = [...tabs].find(([, x]) => x.site === site && x.run === me)?.[0]; if (old && S.st[site] !== 'ok' && await api.tabs.update(old, { active: true }).catch(() => null)) return; if (!await allowed(site) && !await ask(site)) { S.st[site] = 'needs'; return draw(); }
  const page = site === 'pricewatch' ? pwPage() : '', url = page || SEARCH[site](S.term);
  // The list is still open in its tab? Then the page of the product opens there, and not in yet another tab.
  const list = page && old && await api.tabs.get(old).catch(() => null), tab = list && /^https:\/\/tweakers\.net\/pricewatch\//.test(list.url ?? '') ? await api.tabs.update(old, { url, active: front }).catch(() => null) : await api.tabs.create({ url, active: front }).catch(() => null); if (!tab || me !== run) return; tabs.set(tab.id, { site, run: me }); S.st[site] = 'open'; draw();
}
// The Pricewatch: first the product that the ad itself points to, or else the list. No new price in the list? Then the page with the last price.
function pwPage() { if (S.pw) return freshOf(S.pw, S.w) ? '' : pageOf(S.pw, S.w); const u = S.ad?.productUrl ?? ''; return PWPAGE.test(u) && S.term === want(S.ad).term ? u : ''; }
const todo = () => SITES.filter(s => cfg.sites[s] && !DIRECT.includes(s) && !S.st[s]);
// All of them at once: the first in front, the others wait until you go there.
async function openAll() { const l = todo(); for (const s of l) if (s !== l[0]) await openTab(s, false); if (l[0]) await openTab(l[0]); }
const later = ms => new Promise(r => setTimeout(r, ms));
async function readSearch(id) {
  const x = tabs.get(id); if (!x || x.busy) return; if (x.run !== run) return void tabs.delete(id); x.busy = true;
  try {
    for (let i = 0; i < 4; i++) {
      await later(i ? 900 : 350); const tab = await api.tabs.get(id).catch(() => null); if (!tab || x.run !== run || !tabs.has(id)) return; if (!tab.active || tab.status === 'loading') return;
      const r = await readTab(id); if (x.run !== run || !tabs.has(id)) return;
      if (r.type === 'shop' && r.site === 'tweakers' && x.site === 'pricewatch') { S.pw = merge(S.pw, [{ title: r.title, url: r.url, cents: r.price.cents, last: r.last, spec: r.spec, seen: true }], 'url'); S.st.pricewatch = 'ok'; draw(); return; }
      if (r.type === 'ad' || r.type === 'shop') return void tabs.delete(id);
      if (r.type === 'new' && x.site === 'pricewatch') { S.pw = merge(S.pw, r.items.filter(y => !S.pw?.some(z => z.seen && z.url === y.url)), 'url'); S.st.pricewatch = 'ok'; draw(); if (r.items.length) return; continue; }
      if (r.type === 'list' && x.site === (r.site === 'tweakers' ? 'tweakers' : r.site)) { S.lists[x.site] = merge(S.lists[x.site], r.items, 'id'); S.st[x.site] = 'ok'; draw(); if (r.items.length) return; continue; }
      if (S.st[x.site] !== 'ok') { S.st[x.site] = r.type === 'wall' ? 'tabwall' : 'open'; draw(); }
    }
  } finally { x.busy = false; }
}
const merge = (a, b, k) => { const m = new Map((a ?? []).map(x => [x[k], x])); for (const x of b) m.set(x[k], x); return [...m.values()].slice(0, 400); };
api.tabs.onUpdated.addListener((id, d) => { if (tabs.has(id) && d.status === 'complete') readSearch(id); if (id === S.tab && (d.url || d.status === 'complete')) here(); });
api.tabs.onActivated.addListener(({ tabId }) => { if (tabs.has(tabId)) readSearch(tabId); here(); });
api.tabs.onRemoved.addListener(id => { const x = tabs.get(id); if (!x) return; tabs.delete(id); if (x.run === run && S.st[x.site] !== 'ok') { delete S.st[x.site]; draw(); } });

// Are you looking at another ad now? Then only a button, never by itself.
let elsewhere = null;
const isAd = u => /^https:\/\/(www\.marktplaats\.nl\/(v|a)\/|tweakers\.net\/aanbod\/\d+\/|www\.ebay\.nl\/itm\/)/.test(u ?? '');
async function front() { const q = { active: true }; if (WIN) q.windowId = WIN; else q.currentWindow = true; return (await api.tabs.query(q).catch(() => []))[0]; }
async function here() { const tab = await front(), u = tab?.url ?? '', is = tab && isAd(u) && u.split(/[?#]/)[0] !== S.url && !tabs.has(tab.id) ? tab.id : null, away = !!(S.ad && S.tab && tab && tab.id !== S.tab); if (is !== elsewhere || away !== S.away) { elsewhere = is; S.away = away; if (view === 'check') draw(); } }
async function goAd() { const ok = await api.tabs.update(S.tab, { active: true }).catch(() => null); if (!ok) api.tabs.create({ url: S.url }); }

// ---------- Saving
async function toggleSave(r) {
  const a = S.ad, k = keyOf(a); if (S.saved) { await setSaved(l => l.filter(x => x.key !== k)); S.saved = false; return draw(); }
  if ((await getSaved()).length >= LIMIT) return say(t.full); const at = Date.now();
  await setSaved(l => [{ key: k, url: a.url, site: a.site, title: a.title, term: S.term, cents: r.cents, total: r.total, kind: a.price?.kind ?? '', state: r.state?.level ?? null, km: r.dist, place: a.place ?? '', verdict: r.v.kind, normal: r.v.normal?.mid ?? null, fresh: freshNow()?.cents ?? null, rating: a.seller?.rating ?? null, percent: a.seller?.percent ?? null, at, was: [] }, ...l.filter(x => x.key !== k)]); S.saved = true; draw();
}
// Seen before? Then the new price goes along, and the old one is kept.
async function remember(r) { if (!S.saved || !S.ad) return; const k = keyOf(S.ad), v = r.v.kind, n = r.v.normal?.mid ?? null; await setSaved(l => l.map(x => x.key !== k ? x : { ...x, was: x.cents != null && r.cents != null && x.cents !== r.cents ? [...x.was, [x.at || Date.now(), x.cents]] : x.was, cents: r.cents ?? x.cents, total: r.total ?? x.total, at: Date.now(), ...(n ? { verdict: v, normal: n } : {}), state: r.state?.level ?? x.state })); }
function say(text, act, fn) { toast?.remove(); clearTimeout(say.w); toast = h('.toast', { role: 'status' }, h('span', text), act ? h('button.btn', { onclick: () => { toast.remove(); fn(); } }, act) : null); document.body.append(toast); say.w = setTimeout(() => toast.remove(), act ? 7000 : 3000); }

// ---------- Drawing
const since = at => new Date(at).toLocaleDateString(isNl(cfg) ? 'nl-NL' : 'en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
function freshNow() {
  if (S.own) return { cents: S.own, from: t.freshOwn }; const p = S.pw && freshOf(S.pw, S.w); if (p) return { cents: p.cents, from: p.old ? t.freshLast(p.at ? since(p.at) : '') : t.freshPw, url: p.url, old: p.old }; const a = S.ad;
  if (a?.type === 'shop' && !a.used && a.price.coin === 'EUR' && a.price.cents) return { cents: a.price.cents, from: t.freshShop }; if (a?.last?.cents) return { cents: a.last.cents, from: t.freshLast(a.last.at ? since(a.last.at) : ''), old: true }; if (a?.newPrice) return { cents: a.newPrice, from: t.freshPw, url: a.productUrl }; const s = a && said(a.text ?? ''); return s ? { cents: s, from: t.freshSaid, soft: true } : null;
}
const money = p => p.kind === 'FREE' ? t.free : p.cents != null ? p.coin === 'EUR' ? eur(p.cents) : `${p.coin} ${(p.cents / 100).toFixed(2)}` : p.kind === 'BID' ? t.bidOnly : p.kind === 'SWAP' ? t.swap : t.noPrice;
const btn = (cls, ic, label, fn, more = {}) => h('button.btn' + cls, { type: 'button', onclick: fn, ...more }, ic && icon(ic), label);
const top = () => h('header.top', h('button.home', { type: 'button', title: view === 'check' ? 'FairMark' : t.backCheck, onclick: home }, logo(), h('b', 'FairMark')), btn('.bare' + (view === 'watch' ? '.on' : ''), 'bell', fresh && view !== 'watch' ? h('span.num-b', String(fresh)) : null, () => { view = view === 'watch' ? 'check' : 'watch'; form = null; draw(); }, { title: t.watchT, 'aria-label': t.watchT, 'aria-pressed': String(view === 'watch') }), btn('.bare' + (view === 'saved' ? '.on' : ''), 'mark', null, () => { view = view === 'saved' ? 'check' : 'saved'; comparing = false; draw(); }, { title: t.savedT, 'aria-label': t.savedT, 'aria-pressed': String(view === 'saved') }), btn('.bare', 'gear', null, () => api.runtime.openOptionsPage(), { title: t.settings, 'aria-label': t.settings }));
const home = () => { if (view === 'check') return; view = 'check'; comparing = false; form = null; draw(); };
const chip = (cls, text, ic) => h('span.chip' + cls, ic && icon(ic), text);
const made = () => h('p.made', t.madeBy);

let last = '', timer = 0;
// Not with requestAnimationFrame: that one waits forever while the window is behind something.
function draw() { clearTimeout(timer); timer = setTimeout(() => paint().catch(e => console.error(e)), 0); }
async function paint() {
  const y = scrollY, focus = document.activeElement, id = focus?.id, sel = id && focus.selectionStart != null ? [focus.value, focus.selectionStart, focus.selectionEnd] : null;
  const eyes = await getWatches(); fresh = eyes.reduce((s, w) => s + w.fresh, 0); let body; if (view === 'saved') body = await savedView(); else if (view === 'watch') body = watchView(eyes); else body = S.step === 'ready' ? ready() : other(); const mine = ++paint.n; if (mine !== paint.n) return;
  put(app, top(), h('.wrap', view === 'check' ? null : h('div', btn('', 'back', t.backCheck, home, { id: 'back' })), news ? h('.bar', icon('turn'), h('span', t.newV(news)), btn('.go', null, t.newB, () => api.tabs.create({ url: api.runtime.getURL('ui/options.html#app') }))) : null, ...body, made()));
  if (id) { const e = document.getElementById(id); if (e) { if (sel && e.type === 'text') { if (e.id !== 'w-term' && e.id !== 'w-price') e.value = sel[0]; e.focus(); e.setSelectionRange(sel[1], sel[2]); } else e.focus(); } } const now = view + (S.ad?.url ?? '') + run; if (last === now) scrollTo(0, y); else scrollTo(0, 0); last = now;
}
paint.n = 0;
const finder = (value, ph, go) => { const i = h('input', { type: 'text', id: 'term', value, placeholder: ph ?? '', maxLength: 120, spellcheck: false, 'aria-label': t.product }); return h('form.find', { onsubmit: e => { e.preventDefault(); const v = i.value.trim(); if (v) { i.blur(); go(v); } else i.focus(); } }, i, h('button.btn.go', { type: 'submit' }, icon('look'), t.search)); };
function other() {
  const s = S.step; if (s === 'busy') return [h('.card.empty', h('.spin'), h('p.mut', t.busy))];
  const text = { list: t.listP, new: t.listP, gone: t.gone, wall: t.wall, closed: t.closedP, none: t.noAd }[s];
  return [elsewhere ? h('.bar', icon('eye'), h('span', t.other), btn('.go', null, t.check, () => look(elsewhere))) : null, h('.card.empty', logo(), h('h1', t.startT), h('p.mut', text ?? t.startP), finder('', t.startPh, begin))];
}
const pct = (v, a, b) => Math.max(0, Math.min(100, (v - a) / (b - a) * 100));
function gauge(v, total, fresh) {
  const n = v.normal; if (!n || total == null && !fresh) return null; const vals = [n.low, n.high, n.mid, total, fresh].filter(x => x > 0), a = Math.min(...vals) * .75, b = Math.max(...vals) * 1.08, z = pct(n.low, a, b), w = pct(n.high, a, b) - z, x = total == null ? null : pct(total, a, b), f = fresh ? pct(fresh, a, b) : null, safe = p => Math.max(9, Math.min(91, p)), m = z + w / 2;
  const g = h('.gauge', { role: 'img', 'aria-label': `${t.you}: ${eur(total)}. ${t.normal}: ${eur(n.mid)}.${fresh ? ` ${t.fresh}: ${eur(fresh)}.` : ''}` }, h('.rail'), h('.zone'), f == null ? null : h('.tick'), x == null ? null : h('.dot'), x == null ? null : h('span.up', `${t.you} ${eur(total)}`), h('span.dn', t.normal), f == null || Math.abs(safe(f) - safe(m)) < 26 ? null : h('span.fn', t.fresh));
  const set = (q, o) => { const e = g.querySelector(q); if (e) for (const k in o) e.style[k] = o[k]; }; set('.zone', { left: z + '%', width: w + '%' }); set('.dot', { left: x + '%' }); set('.up', { left: safe(x ?? 0) + '%' }); set('.dn', { left: safe(m) + '%', top: '31px' }); set('.fn', { left: safe(f ?? 0) + '%', top: '31px' }); set('.tick', { left: f + '%' }); return g;
}
function mark(st) { if (!st) return null; const l = st.level; return chip(l == null ? '' : l === 0 ? '.bad' : l === 1 ? '.warn' : l > 2 ? '.good' : '', l == null ? t.stateNo : t.states[l]); }
const how = s => s?.pickup && s.send ? t.both : s?.pickup ? t.pickup : s?.send ? t.send : null;

function ready() {
  const a = S.ad, items = Object.values(S.lists).flat(), f = freshNow(), r = check({ ad: a, w: S.w, lists: items, c: cfg, fresh: f && !f.soft && !f.old ? f.cents : null, home: homeOf(cfg) }), v = r.v, out = [];
  if (a && Object.keys(S.lists).length && S.saved && S.noted !== `${run}:${items.length}`) { S.noted = `${run}:${items.length}`; remember(r); }
  if (elsewhere && elsewhere !== S.tab) out.push(h('.bar', icon('eye'), h('span', t.other), btn('.go', null, t.check, () => look(elsewhere)))); else if (S.away) out.push(h('.bar', icon('back'), h('span', a.title.slice(0, 48)), btn('', null, t.backAd, goAd)));
  else if (elsewhere) out.push(h('.bar', icon('eye'), h('span', t.other), btn('.go', null, t.check, () => look(elsewhere))));
  if (a) out.push(adCard(a, r)); const v1 = verdictCard(a, r, f); if (a || items.length) out.push(v1);
  out.push(sourceCard(r)); if (items.length) out.push(resultCard(a, r)); if (a && a.type === 'ad') out.push(sellerCard(a, r), askCard(a, r.state));
  out.push(h('.card', h('.hd', h('h2', t.elsewhere)), h('.more', MORE.map(([n, u]) => h('a.btn', { href: u(S.term), target: '_blank', rel: 'noopener noreferrer' }, n, icon('out')))))); return out;
}
const pic = u => link(u) ? h('img', { src: link(u), alt: '', loading: 'lazy', referrerPolicy: 'no-referrer', onerror: e => { e.target.closest('.ad')?.classList.add('noimg'); e.target.closest('.ad') ? e.target.remove() : e.target.replaceWith(h('.ph')); } }) : null;
function adCard(a, r) {
  const p = a.price ?? {}, img = pic(a.image), st = r.state, d = r.dist, small = []; if (p.kind === 'ASK') small.push(t.bidding); if (a.bids?.high) small.push(t.bidHigh(a.bids.high)); if (r.add) small.push(t.inclShip(r.add));
  const quote = st?.quote && st.from !== 'none' ? h('blockquote', { title: t.stateSays }, st.quote) : null;
  return h('section.card', h(img ? '.ad' : '.ad.noimg', img, h('div', h('h1', a.title), h('.pr.num', h('span', money(p)), small.length ? h('small', small.join(' · ')) : null))),
    h('.chips', h('span.chip', h('i.dotc.c-' + a.site), a.site === 'shop' ? a.host : NAMES[a.site]), a.type === 'ad' ? mark(st) : null, st?.battery ? chip(st.battery < 80 ? '.warn' : '', t.battery(st.battery)) : null, a.reserved ? chip('.warn', t.reservedB) : null, a.ended ? chip('.bad', t.endedB) : null, a.place || d != null ? chip('', [a.place, d != null ? t.km(d) : null, a.country].filter(Boolean).join(', '), 'pin') : null, how(a.shipping) ? chip('', how(a.shipping)) : null, S.w.cpu ? chip('', S.w.cpu) : null, S.w.ram ? chip('', t.kw.ramC(S.w.ram)) : null, S.w.disks === 0 ? chip('', t.disks0) : S.w.disks ? chip('', t.disksN(S.w.disks)) : S.w.storage ? chip('', S.w.storage >= 1000 ? `${num(S.w.storage / 1000)} TB` : `${S.w.storage} GB`) : null),
    quote, st?.clash ? h('p.sm', { style: 'color:var(--warn);margin-top:7px' }, t.stateClash) : null, st?.level != null && st.level < cfg.minState ? h('p.sm.mut', t.below) : null, a.partial ? h('p.sm.mut', t.partial) : null,
    a.type === 'ad' ? h('.foot', h('span'), btn(S.saved ? '.on' : '', 'mark', S.saved ? t.saved : t.save, () => toggleSave(r), { 'aria-pressed': String(S.saved) })) : null);
}
function verdictCard(a, r, f) {
  const v = r.v, shop = a?.type === 'shop', kind = shop ? 'shop' : a ? v.kind : v.normal ? 'bid' : 'unknown', title = shop ? t.kinds.shop : !a ? v.normal ? eur(v.normal.mid) : t.kinds.unknown : v.weak && t.weak(v.kind) || t.kinds[v.kind], why = shop ? [] : a ? v.why.map(w => t.why[w[0]](w[1])) : v.normal ? [] : [t.why.nothing()];
  const busy = Object.values(S.st).includes('busy'); if (busy && !v.normal && a && v.kind !== 'broken') return h('section.card.vd', h('.bar', h('.spin'), h('span', t.busy)));
  const soft = f?.soft, own = h('button', { type: 'button', title: f?.old ? t.lastH : t.freshAsk, onclick: askFresh }, h('small', t.fresh + (f ? `, ${f.from}` : '')), h('b', f ? (soft ? '± ' : '') + eur(f.cents) : t.freshNo));
  return h('section.card.vd.' + kind, { 'aria-live': 'polite' }, h('h2', title), why.length ? h('ul', why.map(x => h('li', x))) : null, a?.type === 'ad' || shop ? gauge(v, shop ? null : r.total, f && !soft && !f.old ? f.cents : null) : null,
    h('.trio', h('div', h('small', `${t.normal}, ${t.normalH}`), h('b', v.normal ? eur(v.normal.mid) : t.freshNo), v.normal && v.normal.n > 2 && v.normal.low !== v.normal.high ? h('small', `${eur(v.normal.low)} tot ${eur(v.normal.high)}`.replace(' tot ', isNl(cfg) ? ' tot ' : ' to ')) : null), S.editFresh ? freshForm() : h('.edit', own, cfg.sites.pricewatch && (!f || soft) && (S.st.pricewatch !== 'ok' || pwPage()) ? btn('.pw', 'out', S.st.pricewatch === 'ok' ? t.pwLast : t.pwLook, () => openTab('pricewatch'), { id: 'pw' }) : null)),
    v.offer && a && !['broken', 'good', 'odd'].includes(v.kind) && (a.price?.kind !== 'FIXED' || v.kind === 'dear') ? h('.chips', chip('.good', t.offer(v.offer), 'chat')) : null,
    v.normal ? h('.foot', icon('info'), h('span', { title: t.basisH }, `${t.basis(v.n)}. ${v.mixed ? t.mixed : t.basisH}`)) : null);
}
function askFresh() { S.editFresh = true; draw(); setTimeout(() => document.getElementById('fresh')?.focus(), 60); }
function freshForm() { const i = h('input', { type: 'text', id: 'fresh', inputMode: 'decimal', placeholder: t.freshPh, 'aria-label': t.freshPh, value: S.own ? String(S.own / 100).replace('.', ',') : '' }), done = () => { if (!S.editFresh) return; const c = toCents(i.value); S.own = c > 0 ? c : null; S.editFresh = false; draw(); }; return h('form', { onsubmit: e => { e.preventDefault(); done(); } }, h('small', t.freshAsk), i, h('button.btn.go', { type: 'submit', style: 'margin-top:6px' }, icon('ok'))); }
function sourceCard(r) {
  const rows = SITES.filter(s => cfg.sites[s]).map(s => {
    const st = S.st[s], l = S.lists[s], tab = !DIRECT.includes(s), n = l && [...r.keep, ...r.out].filter(x => x.site === s), fit = l && r.keep.filter(x => x.site === s).length, pw = s === 'pricewatch' && S.pw, best = pw && freshOf(pw, S.w), more = pw && !best && st === 'ok' && pwPage();
    const go = tab ? () => openTab(s) : async () => { if (st === 'needs' && !await ask(s)) return; one(s); };
    const text = st === 'ok' ? pw ? best ? best.old ? t.foundLast(best.cents) : t.foundNew(best.cents) : pw.length ? t.foundNoNew : t.zero : n?.length ? t.found(fit, n.length) : t.zero : st === 'busy' ? t.reading : st === 'open' ? t.waits : st === 'tabwall' ? t.wallS : st === 'wall' ? t.wallS : st === 'net' ? t.net : null;
    const again = st === 'wall' ? () => fallback(s) : go; return h('div', h('i.dotc.c-' + s), h('b', NAMES[s]), h('span.r', text), st === 'busy' ? h('.spin') : more ? btn('', 'out', t.pwPrice, go, { title: t.pwLast }) : btn(st === 'ok' ? '.bare' : '', st === 'ok' ? 'turn' : tab || st === 'wall' ? 'out' : null, st === 'ok' ? null : st === 'needs' ? t.needs : st === 'open' || st === 'tabwall' ? t.goThere : tab || st === 'wall' ? t.idle : t.search, again, { 'aria-label': `${NAMES[s]}: ${st === 'needs' ? t.needs : t.idle}`, title: NAMES[s] }));
  });
  return h('section.card', h('.hd', h('h2', t.product)), finder(S.term, '', again), h('p.sm.mut', { style: 'margin-top:6px' }, t.termH), btn('', 'bell', t.watchIt, () => { const n = r.v.normal?.mid; form = { id: '', term: S.term + (S.w.cpu && !insides(S.term).cpu ? ' ' + S.w.cpu : ''), price: n && r.v.n > 2 ? Math.round(n * .85 / 100) * 100 : 0, deal: true, pct: 15, every: 24 }; view = 'watch'; draw(); }, { id: 'eye', style: 'margin-top:9px' }), h('.hd', { style: 'margin:14px 0 0' }, h('h2', t.where), todo().length > 1 ? btn('', 'out', t.openAll(todo().length), openAll, { id: 'all' }) : null), h('.src', rows), SITES.some(s => cfg.sites[s] && !DIRECT.includes(s)) ? h('p.sm.mut', { style: 'margin-top:6px' }, t.whereH) : null);
}
// Marktplaats wants something first (a check, for example): then that one goes through a tab too.
async function fallback(site) { const me = run, tab = await api.tabs.create({ url: SEARCH[site](S.term), active: true }).catch(() => null); if (!tab || me !== run) return; tabs.set(tab.id, { site, run: me }); S.st[site] = 'open'; draw(); }
function item(x, total, why) {
  const bits = [x.place, x.dist != null ? t.km(x.dist) : null, x.country ? `${t.from} ${x.country}` : null, x.state.level != null ? t.states[x.state.level] : null, x.disks === 0 ? t.disks0 : x.disks ? t.disksN(x.disks) : null, x.seller?.percent != null ? `${num(x.seller.percent)}%` : x.stars != null ? `★ ${num(x.stars)}` : null].filter(Boolean), note = x.match.why && t.mw[x.match.why[0]] ? t.mw[x.match.why[0]](x.match.why[1]) : null, kit = x.kit && (why === 'kit' || x.kit[2] === 'more') && !x.kit[0].startsWith('disksYes') ? t.kw[x.kit[0]](x.kit[1]) : null;
  return h('a.it', { href: x.url, target: '_blank', rel: 'noopener noreferrer', title: x.title }, pic(x.image) ?? h('.ph'), h('div', h('h3', x.title), h('p', h('i.dotc.c-' + x.site), [NAMES[x.site], ...bits].join(' · ')), why && note || kit ? h('p', [why ? note : null, kit].filter(Boolean).join(', ')) : null), h('.p', h('b', x.cents != null ? eur(x.cents) : money(x.price)), x.add ? h('small', t.shipPlus(x.add)) : x.shipping?.cost === 0 ? h('small', t.shipIn) : null, total != null && x.total != null && x.total < total * .985 ? h('em', t.saves(Math.round(total - x.total))) : null, x.total != null && x.no.length === 0 && mid && x.total < mid * .5 ? h('small.odd-t', t.kinds.odd) : null));
}
function fold(id, title, kids, big) { return h('details', { open: openD.has(id), ontoggle: e => { e.target.open ? openD.add(id) : openD.delete(id); } }, h('summary', icon('down'), title), kids); }
let mid = 0;
function resultCard(a, r) {
  mid = r.v.n > 2 ? r.v.normal.mid : 0; const sell = a?.type === 'ad' && r.total != null, cheap = sell ? r.cheaper : [], rest = r.keep.filter(x => !cheap.includes(x)), kids = [], MAX = 60; if (sell) kids.push(h('.hd', h('h2', cheap.length ? t.cheaper(cheap.length) : t.noCheaper)), ...cheap.slice(0, MAX).map(x => item(x, r.total)));
  if (rest.length) sell ? kids.push(fold('rest', t.others(rest.length), rest.slice(0, MAX).map(x => item(x, r.total)))) : kids.push(h('.hd', h('h2', t.results(rest.length))), ...rest.slice(0, MAX).map(x => item(x))); else if (!sell) kids.push(h('.hd', h('h2', t.results(0))));
  if (r.out.length) { const by = new Map(); for (const x of r.out) { const k = x.no[0]; by.set(k, [...(by.get(k) ?? []), x]); } kids.push(fold('out', t.hidden(r.out.length), [...by].sort((x, y) => (x[0] === 'model') - (y[0] === 'model')).map(([k, l]) => [h('p.why', `${t.no[k]} (${l.length})`), ...l.slice(0, 30).map(x => item(x, null, k))]))); } return h('section.card', kids);
}
function sellerCard(a, r) {
  const s = a.seller ?? {}, sg = signals(a, r.v), good = pluses(a), warn = cfg.warn ? sg.list : [], lines = []; const rate = s.percent != null ? t.percent(s.percent, s.reviews) : s.reviews === 0 ? t.noRev : s.rating != null && s.reviews ? t.stars(s.rating, s.reviews) : t.unknownRev, y = s.years ?? (s.since ? Math.floor((Date.now() - s.since) / 3.156e10) : null);
  lines.push(rate, y != null ? t.years(y) : null, s.ads ? t.ads(s.ads) : null, s.sold ? t.sold(s.sold) : null, s.business ? t.business : null); const seen = good.filter(g => !['reviews', 'percent', 'years', 'business'].includes(g[0]));
  return h('section.card', h('.hd', icon('user'), h('h2', t.seller)), h('p', lines.filter(Boolean).join(' · ')),
    cfg.warn ? warn.length ? [h('.hd', { style: 'margin:13px 0 7px' }, h('h2', sg.level === 2 ? t.watch2 : t.watch)), h('ul.pts', warn.map(x => h('li', h(x.weight > 1 ? 'span.b' : 'span.w', icon('warn')), h('span', t.sig[x.code](x.arg)))))] : h('ul.pts', { style: 'margin-top:9px' }, h('li', h('span.g', icon('ok')), h('span', t.calm))) : null,
    seen.length ? h('ul.pts', { style: 'margin-top:8px' }, seen.map(g => h('li', h('span.g', icon('ok')), h('span', t.plus[g[0]](...g.slice(1)))))) : null,
    cfg.warn && warn.length ? h('p.sm.mut', { style: 'margin-top:9px' }, t.watchH, ' ', a.site !== 'ebay' ? h('a', { href: POLICE, target: '_blank', rel: 'noopener noreferrer' }, t.police) : null) : null);
}
function askCard(a, st) {
  if (a.reserved || a.ended) return null; const q = questions(a, S.w, st); if (!q.length) return null;
  return h('section.card', h('.hd', icon('chat'), h('h2', t.ask), btn('.bare', 'copy', t.copy, async () => { const text = `${t.hello}\n${q.map(x => '- ' + t.qs[x]).join('\n')}\n\n${t.bye}`; try { await navigator.clipboard.writeText(text); say(t.copied); } catch { const x = h('textarea', { value: text }); document.body.append(x); x.select(); document.execCommand('copy'); x.remove(); say(t.copied); } })), h('ul.pts', q.map(x => h('li', h('span.mut', '•'), h('span', t.qs[x])))));
}

// ---------- The saved list
const stars = x => x.percent != null ? `${num(x.percent)}%` : x.rating != null ? `★ ${num(x.rating)}` : '';
async function savedView() {
  const l = await getSaved(); for (const k of picked) if (!l.some(x => x.key === k)) picked.delete(k); if (!l.length) return [h('.card.empty', logo(), h('h1', t.savedT), h('p.mut', t.savedNo))];
  const chosen = l.filter(x => picked.has(x.key)); if (comparing && chosen.length > 1) return [h('section.card', h('.hd', h('h2', t.compare), btn('.bare', 'back', t.compareStop, () => { comparing = false; draw(); })), h('.tbl', table(chosen)))];
  return [h('section.card', h('.hd', h('h2', `${t.savedT} (${l.length})`), btn(chosen.length > 1 ? '.go' : '', null, t.compare, () => { comparing = true; draw(); }, { disabled: chosen.length < 2 })), l.length > 1 ? h('p.sm.mut', t.compareH) : null, l.map(row))];
}
const priceOf = x => x.cents != null ? eur(x.cents) : money({ kind: x.kind });
function row(x) {
  const old = x.was.at(-1)?.[1], box = h('input', { type: 'checkbox', id: 'c' + x.key, checked: picked.has(x.key), disabled: picked.size >= 4 && !picked.has(x.key), 'aria-label': `${t.compare}: ${x.title}`, onchange: e => { e.target.checked ? picked.add(x.key) : picked.delete(x.key); draw(); } });
  return h('.sv', box, h('div', h('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer' }, x.title), h('p', [NAMES[x.site], x.state != null ? t.states[x.state] : null, x.place, x.km != null ? t.km(x.km) : null, stars(x)].filter(Boolean).join(' · ')), h('p', t.kinds[x.verdict] ? h('span.' + x.verdict + '-t', t.kinds[x.verdict]) : null, ' ', t.on(new Date(x.at).toLocaleDateString(isNl(cfg) ? 'nl-NL' : 'en-GB', { day: 'numeric', month: 'short' })))),
    h('.p.num', h('b', priceOf(x)), old != null && old !== x.cents ? h('small.mut', t.was(old)) : null, btn('.bare', 'x', null, async () => { await setSaved(l => l.filter(y => y.key !== x.key)); if (S.ad && keyOf(S.ad) === x.key) S.saved = false; draw(); say(t.removed, t.undo, async () => { await setSaved(l => [x, ...l.filter(y => y.key !== x.key)]); if (S.ad && keyOf(S.ad) === x.key) S.saved = true; draw(); }); }, { title: t.remove, 'aria-label': `${t.remove}: ${x.title}` })));
}
function table(l) {
  const best = (f, low = true) => { const v = l.map(f).filter(x => x != null); if (v.length < 2) return null; const b = low ? Math.min(...v) : Math.max(...v); return v.every(x => x === b) ? null : b; }, line = (label, show, f, low) => { const b = f && best(f, low); return h('tr', h('th', label), l.map(x => h('td' + (b != null && f(x) === b ? '.best' : ''), show(x) || '-'))); };
  return h('table', h('tr', h('th', ''), l.map(x => h('td', h('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer' }, x.title)))), line(t.rows.price, priceOf, x => x.verdict === 'odd' || x.verdict === 'broken' ? null : x.total ?? x.cents), line(t.rows.verdict, x => t.kinds[x.verdict]), line(t.rows.normal, x => eur(x.normal)), line(t.rows.fresh, x => eur(x.fresh)), line(t.rows.state, x => x.state != null ? t.states[x.state] : '', x => x.state, false), line(t.rows.km, x => x.km != null ? t.km(x.km) : '', x => x.km), line(t.rows.seller, stars), line(t.rows.site, x => NAMES[x.site]));
}

// ---------- The price watch
const day = ts => new Date(ts).toLocaleString(isNl(cfg) ? 'nl-NL' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), patch = (id, c) => setWatches(l => l.map(x => x.id === id ? { ...x, ...c } : x));
async function glance(id) { if (glancing.has(id)) return; glancing.add(id); draw(); await api.runtime.sendMessage({ type: 'glance', id }).catch(() => {}); glancing.delete(id); draw(); }
function watchView(l) {
  if (fresh && !document.hidden) setWatches(x => x.map(w => ({ ...w, fresh: 0 }))).then(badge);
  const head = h('section.card', h('.hd', icon('bell'), h('h2', t.watchT), !form && l.length ? btn('.go', 'plus', t.watchNew, () => { form = blankWatch(); draw(); }, { id: 'w-new' }) : null), h('p.sm.mut', t.watchP, ' ', t.watchBg), cfg.watch ? null : h('p.sm', { style: 'color:var(--warn);margin-top:6px' }, t.watchOff), !form && !l.length ? h('.find', { style: 'margin-top:12px' }, btn('.go', 'plus', t.watchNew, () => { form = blankWatch(); draw(); }, { id: 'w-new' })) : null, form && !form.id ? watchForm(l) : null);
  return [head, l.length ? h('section.card', l.map(w => form?.id === w.id ? h('.wt', watchForm(l)) : watchRow(w)), h('p.sm.mut', { style: 'border-top:1px solid var(--line);padding-top:9px;margin-top:4px' }, t.watchSites)) : null];
}
const blankWatch = () => ({ id: '', term: '', price: 0, deal: true, pct: 15, every: 24 });
// The form keeps what you typed in `form`, because the window is drawn again after every click.
function watchForm(l) {
  const f = form, chips = (k, list, label) => h('.seg', { role: 'group' }, list.map(v => h('button', { type: 'button', id: `w-${k}-${v}`, 'aria-pressed': String(f[k] === v), onclick: () => { f[k] = v; draw(); } }, label(v)))), err = f.err ? h('p.sm', { role: 'alert', style: 'color:var(--bad)' }, f.err) : null;
  return h('form.form', { onsubmit: async e => { e.preventDefault(); const price = f.priceText != null ? toCents(f.priceText) ?? 0 : f.price, term = f.term.trim(); if (!term) return document.getElementById('w-term').focus(); if (!price && !f.deal) { f.err = t.watchNone; return draw(); } if (!f.id && l.length >= MOST) { f.err = t.watchFull; return draw(); }
    const old = l.find(x => x.id === f.id), w = cleanWatch({ ...(old && old.term === term ? { ...old, seen: old.price === price && old.deal === f.deal && old.pct === f.pct ? old.seen : {} } : { on: old?.on }), id: f.id || crypto.randomUUID(), term, price, deal: f.deal, pct: f.pct, every: f.every, made: old?.made ?? Date.now() }); form = null; await setWatches(x => old ? x.map(y => y.id === w.id ? w : y) : [w, ...x]); glance(w.id); } },
    h('label', t.product, h('input', { type: 'text', id: 'w-term', value: f.term, placeholder: t.startPh, maxLength: 120, spellcheck: false, oninput: e => { f.term = e.target.value; } })),
    h('label', t.watchPrice, h('input', { type: 'text', id: 'w-price', inputMode: 'decimal', value: f.priceText ?? (f.price ? String(f.price / 100).replace('.', ',') : ''), placeholder: t.none, oninput: e => { f.priceText = e.target.value; } }), h('small', t.watchPriceH)),
    h('.f', h('.row', h('span', t.watchDeal), h('button.tg', { type: 'button', role: 'switch', id: 'w-deal', 'aria-checked': String(f.deal), 'aria-label': t.watchDeal, onclick: () => { f.deal = !f.deal; f.err = ''; draw(); } }, h('i'))), f.deal ? [h('small', t.watchDealH), chips('pct', PCTS, v => v + '%')] : null),
    h('.f', t.watchEvery, chips('every', EVERY, v => t.every[v])), err, h('.two', h('button.btn.go', { type: 'submit', id: 'w-ok' }, icon('ok'), f.id ? t.watchKeep : t.watchAdd), btn('.bare', null, t.cancel, () => { form = null; draw(); })));
}
function watchRow(w) {
  const best = w.finds[0], lowest = w.hist.length > 1 ? Math.min(...w.hist.map(x => x[1])) : null, cell = (a, b, c = '') => h('div', a, h('b' + c, b));
  return h('.wt' + (w.on ? '' : '.off'), h('.hd', h('h3', w.term), h('button.tg', { type: 'button', role: 'switch', id: 'w-on-' + w.id, 'aria-checked': String(w.on), 'aria-label': `${t.watchOn}: ${w.term}`, title: t.watchOn, onclick: () => patch(w.id, { on: !w.on, fresh: 0 }) }, h('i'))), h('p.sm.mut', `${t.watchRule(w)} · ${t.every[w.every].toLowerCase()}`),
    w.last && w.state === 'ok' ? h('.now.num', cell(t.watchLow, w.low ? eur(w.low) : t.watchNothing, best?.hit ? '.hit' : ''), w.normal && w.n >= 4 ? cell(t.normal, eur(w.normal)) : null, lowest ? cell(t.watchLowest, eur(lowest)) : null) : null, w.state === 'ok' && w.n < 4 && w.deal ? h('p.sm.mut', t.watchFew) : null, w.state && w.state !== 'ok' ? h('p.sm', { style: 'color:var(--warn)' }, t.watchErr[w.state]) : null,
    w.finds.length ? fold('w' + w.id, t.results(w.finds.length), w.finds.map(f => h('a.it', { href: f.url, target: '_blank', rel: 'noopener noreferrer' }, h('div', h('h3', f.title), h('p', h('i.dotc.c-' + f.site), [NAMES[f.site], f.place, f.km != null ? t.km(f.km) : null].filter(Boolean).join(' · '))), h('.p', h('b', eur(f.total)), f.odd ? h('small.odd-t', t.kinds.odd) : f.hit ? h('em', t.watchHit) : null)))) : null,
    h('p.sm.mut', { style: 'margin-top:5px' }, w.last ? t.watchLast(day(w.last)) : t.watchNever), h('.acts', glancing.has(w.id) ? h('span.btn.bare', h('.spin'), t.busy) : btn('.bare', 'turn', t.watchNow, () => glance(w.id)), btn('.bare', 'look', t.watchAll, () => { view = 'check'; begin(w.term); }), h('span', { style: 'flex:1' }), btn('.bare', 'pen', null, () => { form = { ...w, priceText: undefined }; draw(); }, { title: t.edit, 'aria-label': `${t.edit}: ${w.term}` }), btn('.bare', 'x', null, async () => { await setWatches(l => l.filter(x => x.id !== w.id)); badge(); say(t.removed, t.undo, () => setWatches(l => [w, ...l.filter(x => x.id !== w.id)])); }, { title: t.remove, 'aria-label': `${t.remove}: ${w.term}` })));
}

// ---------- Start
const WIN = +new URLSearchParams(location.search).get('win') || 0;
async function settings() { cfg = await getCfg(); t = words(isNl(cfg)); applyTheme(cfg); document.documentElement.lang = isNl(cfg) ? 'nl' : 'en'; }
async function start() {
  await settings(); await load(); news = await api.runtime.sendMessage({ type: 'news' }).catch(() => '') || ''; draw();
  const { go } = await api.storage.session.get('go').catch(() => ({})); if (go && Date.now() - go.at < 15000 && (!WIN || go.win === WIN)) { api.storage.session.remove('go'); return look(go.tab); } const tab = await front(); if (tab && isAd(tab.url)) look(tab.id); else { await here(); draw(); }
}
api.storage.onChanged.addListener(async (c, area) => {
  if (area === 'session' && c.go?.newValue) { const g = c.go.newValue; const w = WIN || (await api.windows.getCurrent().catch(() => null))?.id; if (g.win === w) { api.storage.session.remove('go'); look(g.tab); } }
  if (area === 'local' && c.cfg) { const old = cfg; await settings(); if (S.step === 'ready' && S.w && DIRECT.some(s => cfg.sites[s] && !old.sites[s])) search(); draw(); }
  if (area === 'local' && c.watches) draw();
  if (area === 'local' && c.saved) { const s = S, k = s.ad && keyOf(s.ad); if (k) s.saved = (await getSaved()).some(x => x.key === k); if (view === 'saved') draw(); }
});
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => cfg && applyTheme(cfg));
start();
