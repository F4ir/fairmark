// Puts everything together: the ad, the results of the sites and your settings.
import { asks, read, insides, textDisks, match, part, differs, several, wanted, plain, strange, ownPart, sameKind, types, COPY } from './model.js';
import { judgeState } from './state.js';
import { SHOPS } from './shared.js';
import { look, sought } from './look.js';
import { verdict, fake, tooCheap } from './price.js';
import { signals } from './signals.js';
import { placeOf, postcode, km } from './places.js';
import { CALM } from './words.js';

export const want = (ad, term) => {
  const w = find(ad, term); if (!w) return w; if (w.tyre) w.rims = RIMS.test(plain(ad && ad.type !== 'shop' ? `${ad.title} ${ad.text ?? ''}` : term)) && !/\b(zonder|geen|excl\w*)\s(?:de\s)?velgen\b/.test(plain(ad?.text ?? '')); w.many = Math.max(ad && ad.type !== 'shop' ? count(ad.title, w) : 0, count(term, w)); const p = ownPart(term ?? ad.title, w); if (p) { w.extra = p; if (term == null && !plain(w.term).includes(p)) w.term += ' ' + p; } return w;
};
// The 7X in "Fenix 7X" is its name, not seven of them.
const count = (title, w) => { const n = several(title); return n > 1 && plain(w.term).split(' ').some(x => x.endsWith(n + 'x')) ? 0 : n; };
const find = (ad, term) => {
  const own = ad ? read(ad.title, { category: ad.category, brand: ad.brand ?? ad.attrs?.find(a => /^(merk|brand|marke)$/i.test(a[0]))?.[1] }) : null; if (term == null) {
    // A title such as "Mooie NAS te koop" says little: then the product that the site itself linked to it, or the text.
    if (own && !own.base && ad.product) { const p = read(ad.product, { category: ad.category }); if (p.base) return { ...p, storage: own.storage ?? p.storage, disks: own.disks }; }
    if (own && !own.base && own.nas) { const p = read(String(ad.text ?? '').slice(0, 400), { category: ad.category, brand: own.brand }); if (p.base && /^(ds|rs|ts|tvs)\d/.test(p.base)) return p; }
    return withText(own, ad);
  }
  const w = read(term, { category: ad?.category }); if (!own) return w; if (own.nas && !w.desk) w.nas = true; const o = withText(own, ad); if (w.storage == null) w.storage = w.nas ? null : o.storage; if (w.disks == null && w.nas) w.disks = o.disks; if (w.base && w.base === o.base && !w.whole) { w.cpu ??= o.cpu; w.ram ??= o.ram; } return w;
};
// Disks and storage are often only in the text.
function withText(w, ad) {
  if (!w || !ad?.text) return w; if (w.nas && w.disks == null) w.disks = textDisks(ad.text);
  if (w.comp && !w.whole && (!w.cpu || !w.ram)) { const a = insides(told(ad, /processor|cpu|geheugen|memory|\bram\b/i), true), b = insides(ad.text, true); w.cpu ??= a.cpu ?? b.cpu; w.ram ??= a.ram ?? b.ram; }
  if (!w.nas && w.storage == null && ad.attrs) w.storage = stored(ad); return w;
}
export function costs(x, c, dist) {
  const s = x.shipping ?? {}; if (!c.addShip || c.get === 'pickup' && s.pickup !== false) return 0; if (s.pickup && c.get !== 'send' && (dist == null || dist <= (c.radius || 50))) return 0; return s.cost > 0 ? s.cost : 0;
}
export const real = p => p && p.coin === 'EUR' && p.cents > 0 && !fake(p.cents) ? p.cents : null;

// Things that are a part of one product and a product of their own as well: a cooler, a power supply, a game.
const KINDS = /^\w*(koeler|cooler|fan|ventilator|dock|dockingstation|controllers?|remote|afstandsbediening|charger|lader|oplader|scherm|display|lcd|standaard|houder|holder|beugel|bracket|mount|accu|akku|battery|batterij|psu|voeding|netzteil|adapter|kabel|cable|game|games|spel|spellen|filter|case|moederbord|motherboard|mainboard|stylus|strap|bandjes?|draagtas|tas|sleeve|borstel|mand|bak)$/;
const told = (x, re) => (x.attrs ?? []).filter(a => re.test(a[0])).map(a => a.join(' ').replace(/[()]/g, ' ')).join(' ; '), stored = x => { const a = (x.attrs ?? []).find(a => /opslag|geheugen|capaciteit|speicher|storage|capacity/i.test(a[0]) && !/ram|werkgeheugen/i.test(a[0])); return a ? read('x ' + a[1]).storage : null; };
// Everything FairMark thinks about one search result.
const RIMS = /\b(op|met|incl|inclusief|\+)\s?(?:\w+\s){0,3}?\w*velg(en)?\b|\bvelgen(set)?\b/;
export function weigh(x, w, c, home, kind = '') {
  // The first lines of the text say which product it is. The rest of it is for everything else.
  const m = match(w, x.title, x.short ?? x.text), l = look(x, w, kind), st = judgeState(x), r = read(x.title, { category: w.nas ? 'nas' : '' }); if (w.nas && r.disks == null && x.text) r.disks = textDisks(x.text); if (w.cpu || w.ram) { const a = insides(x.title), b = insides(x.text ?? '', true), d = insides(told(x, /processor|cpu|geheugen|memory|\bram\b/i), true); r.cpu = a.cpu ?? d.cpu ?? b.cpu; r.ram = a.ram ?? d.ram ?? b.ram; } if (!w.nas && w.storage && r.storage == null) r.storage = stored(x);
  const dist = km(home, placeOf(x)), price = real(x.price), add = costs(x, c, dist), kit = m.level === 'other' ? null : differs(w, r), words = c.skip.split(',').map(s => plain(s).trim()).filter(Boolean), p = plain(`${x.title} ${x.text}`), se = x.seller ?? {}, stars = se.percent != null ? se.percent / 20 : se.rating != null && se.reviews !== 0 ? se.rating / (se.max || 5) * 5 : null, no = [];
  const out = { ...x, match: m, state: st, dist, cents: price, add, total: price == null ? null : price + add, kit, stars, disks: r.disks, storage: r.storage, many: count(x.title, w), really: l.hard || l.soft, common: /^(print|digital)$/.test(l.hard) ? l.hard : '', set: l.set, doubt: l.doubt, no };
  if (wanted(x.title) || asks(x.text)) no.push('wanted'); if (m.level === 'other') no.push('model');  const info = {}; if (w.extra) { if (!sameKind(w.extra, x.title) || !ownPart(x.title, w) || w.calm && /\bcomplee?te?\b/.test(plain(x.title)) && !w.tokens.some(y => /^complee?te?$/.test(y))) no.push('model'); } else if (c.noParts && part(x.title, w, info)) { no.push('part'); out.word = KINDS.test(info.word ?? '') && !(info.word === 'case' && w.tokens.includes('airpods')) ? info.word : ''; if (!out.word && !info.fixed && l.soft !== 'acc') out.common = info.word ?? ''; } else if (c.noParts && l.soft && !l.hard && m.level !== 'other') { no.push('part'); out.word = '~' + l.soft; } if (COPY.test(plain(x.title)) && !COPY.test(plain(w.term))) no.push('copy'); if (l.hard && m.level !== 'other') no.push('other'); if (out.many > 1 && out.many !== (w.many ?? 0)) no.push('many'); else if (w.many > 1 && out.many !== w.many) no.push('single');
  if (l.doubt) no.push('version');
  // Tyres on rims cost far more than loose tyres.
  if (w.tyre && m.level !== 'other' && RIMS.test(p) !== !!w.rims) { no.push('kit'); out.rims = true; }; if (m.level === 'maybe' && !c.maybe) no.push('maybe'); if (kit && kit[2] !== 'more' && c.sameKit) no.push('kit');
  if (st.level === 0 && (c.noParts || c.minState > 0)) no.push('broken'); else if (st.level != null && st.level < c.minState) no.push('state');
  if (x.reserved && !c.reserved) no.push('reserved'); if (words.some(s => p.includes(s))) no.push('word');
  if (price != null && (c.minPrice && price < c.minPrice * 100 || c.maxPrice && out.total > c.maxPrice * 100)) no.push('price');
  if (x.country && !c.abroad) no.push('abroad'); if (c.radius && dist != null && dist > c.radius && !(c.sendFar && x.shipping?.send)) no.push('far');
  if (c.get === 'pickup' && x.shipping?.pickup === false || c.get === 'pickup' && x.site === 'ebay' && !x.shipping?.pickup || c.get === 'send' && x.shipping?.send === false) no.push('get');
  if (c.minRating && (stars == null ? !c.unknownSeller : stars < c.minRating)) no.push('seller');
  return out;
}
const usable = x => x.match.level === 'exact' && x.cents != null && !x.rims && !x.no.some(n => ['wanted', 'model', 'other', 'version', 'part', 'many', 'single', 'broken', 'copy'].includes(n)) && x.state.level !== 0 && x.state.level !== 1;

// Is it really a part, or does this product just carry such a word ("Corsair RM850x voeding")? The prices tell.
function settle(w, lists, ad) {
  if (!w.extra || !KINDS.test(w.extra)) return w; const l = lists.filter(x => real(x.price) && !wanted(x.title) && match(w, x.title, x.text).level === 'exact'), mid = a => verdict({ prices: a.map(x => x.price.cents) }).normal?.mid, a = l.filter(x => sameKind(w.extra, x.title)), b = l.filter(x => !sameKind(w.extra, x.title) && !part(x.title, w)); if (!b.length) return w;
  const mine = mid(a) ?? real(ad?.price); return mine && mid(b) < mine * 1.7 ? { ...w, extra: '' } : w;
}
// "KitchenAid Artisan" can be a mixer, a kettle or a blender. Then it is what most of them are, as long as nobody said which one.
function sortOf(w, lists) {
  if (w.base || w.types?.length || w.extra) return w; const n = new Map(), l = lists.filter(x => match(w, x.title, x.short ?? x.text).level === 'exact').map(x => types(x.title)).filter(x => x.length); for (const k of l.flat()) n.set(k, (n.get(k) ?? 0) + 1); const [k, c] = [...n].sort((a, b) => b[1] - a[1])[0] ?? []; return c > 2 && c > l.length * .6 ? { ...w, types: [k] } : w;
}
// Things that are copied so well and so often that a low price says enough.
export const FAKES = /\b(airpods|airwrap|supersonic|rolex|omega|gucci|prada|louis vuitton|moncler|canada goose|north face|stone island|jordan|yeezy|ugg|labubu|ray-?ban|cartier|hermes|balenciaga)\b/i;
export function check({ ad, w, lists, c, fresh, home }) {
  w = settle(w, lists, ad);
  w = sortOf(w, lists); const near = lists.filter(x => match(w, x.title, x.short ?? x.text).level === 'exact'), kind = sought(ad, w, near);
  const seen = new Set(ad?.id ? [`${ad.site}:${ad.id}`] : []), all = [];
  for (const x of lists) { const k = `${x.site}:${x.id}`; if (seen.has(k)) continue; seen.add(k); all.push(weigh(x, w, c, home, kind)); }
  // The same ad twice counts once for the price, and one shop with thirty of them counts three times at most. The page of the ad itself does not count at all.
  const twice = new Map(), same = x => x.seller?.id ? `${x.site}:${x.seller.id}:${x.cents}` : plain(x.title).replace(/\W/g, '') + ':' + x.cents + ':' + plain(x.place); 
  // Most of them carry such a word, or it costs about as much as the ones without: then it is the product itself.
  const fits = all.filter(x => x.match.level === 'exact' && !x.no.some(n => n !== 'part' && n !== 'state' && n !== 'far')), plainOnes = fits.filter(x => !x.no.includes('part')), mid0 = verdict({ prices: plainOnes.map(x => x.total).filter(Boolean) }).normal?.mid, worded = fits.filter(x => x.word);
  for (const x of worded) if (worded.filter(y => y.word === x.word).length > fits.length / 2 && fits.length > 2 && !(plainOnes.length > 1 && mid0 && x.total && x.total < mid0 * .6) || plainOnes.length > 1 && mid0 && x.total >= mid0 * .7) x.no = x.no.filter(n => n !== 'part');
  // "Brooks B17 zadel", "Jellycat knuffel": nearly all of them say it, and there are no others to compare with that cost more. Then it is what the product is.
  const body = all.filter(x => x.match.level === 'exact' && !x.no.some(n => !['part', 'other', 'state', 'far'].includes(n)) && (x.common || !x.no.includes('part') && !x.no.includes('other'))), bare = body.filter(x => !x.common && x.total), mid1 = bare.length > 1 ? verdict({ prices: bare.map(x => x.total) }).normal?.mid : 0, near0 = ad && real(ad.price);
  for (const k of new Set(body.map(x => x.common).filter(Boolean))) { const l = body.filter(x => x.common === k); if (l.length > 3 && l.length > body.length * .5) for (const x of l) if (x.total && x.total >= Math.max(mid1 * .6, (near0 || 0) * .35)) x.no = x.no.filter(n => n !== 'part' && n !== 'other'); }
  let use = all.filter(usable).filter(x => { const k = same(x), n = twice.get(k) ?? 0; twice.set(k, n + 1); return n < (x.seller?.id ? 3 : 1); });
  // A complete set costs more than the thing alone, so it only counts when there is little else.
  const loose = use.filter(x => !x.set); if (loose.length >= 3 || loose.length && loose.length >= use.length / 2) use = loose;
  const st = ad ? judgeState(ad) : null, tight = use.filter(x => !x.kit); let mixed = false; if (tight.length >= 3 || c.sameKit && tight.length || w.pi) use = tight; else if (use.length > tight.length) mixed = true;
  // New next to new, and used next to used, as soon as there are enough of them.
  const alike = use.filter(x => st?.level === 4 ? x.state.level >= 3 : x.state.level !== 4); if (alike.length >= 3) use = alike;
  // Shops give warranty and ask more, so they only count when there are too few ads from people.
  const people = use.filter(x => !SHOPS.includes(x.site)); if (people.length >= 3) use = people;
  // Copies ask a copy's price. What costs less than a third of new does not say what a real one is worth.
  if (FAKES.test(w.term) && fresh?.cents && fresh.exact !== false) { const honest = use.filter(x => x.total >= fresh.cents * .35); if (honest.length) use = honest; }
  const calm = !!w.calm || near.length > 2 && near.filter(x => CALM.test(plain(x.title))).length > near.length * .4;
  const dist = ad ? km(home, placeOf(ad)) : null, high = ad?.bids?.high ?? 0, cents = ad ? real(ad.price) && Math.max(real(ad.price), high) : null, add = ad ? costs(ad, c, dist) : 0, total = cents == null ? null : cents + add, say = () => verdict({ ask: ad?.type === 'shop' && !ad.used ? null : total, prices: use.map(x => x.total), fresh, state: st?.level, calm }); let v = say();
  // Far too cheap and with a word that FairMark does not know: most likely an accessory that is not in the list.
  if (c.noParts && v.sure) { const mid = v.normal.mid; for (const x of all) if (!x.no.length && x.total != null && (x.total < mid * .35 && strange(x.title, w) || v.n > 3 && x.total < mid * .1)) x.no.push('odd'); if (use.some(x => x.no.includes('odd'))) { use = use.filter(x => !x.no.includes('odd')); v = say(); } }
  // Half price is a good deal, unless the ad itself asks for trouble too: pay first, contact outside the site, a brand new seller.
  if (c.warn && ad?.type === 'ad' && v.kind === 'good' && v.sure && v.ratio < .5 && signals(ad, v).level === 2) v.kind = 'odd';
  // A round oak table is not one product: from a hundred to a thousand euros is all normal. Then it says so, and does not judge.
  if (w.vague && v.normal && v.n > 1 && (v.normal.high > v.normal.low * 1.5 || v.n > 3 && v.normal.max > v.normal.min * 3 || v.ratio < .5 || v.ratio > 1.9) && ['good', 'fair', 'dear', 'odd', 'bid'].includes(v.kind)) { const whole = x => Math.round(x / 100) * 100, low = whole(v.normal.low), high = whole(v.normal.high); v.loose = true; v.sure = 0; delete v.offer; if (v.kind !== 'bid') { v.kind = 'unknown'; v.why = [['loose', [low, high, total < low ? -1 : total > high ? 1 : 0]]]; } else v.why = [['loose', [low, high]]]; }
  // Far too cheap is not simply "cheaper": it stands apart, so you look twice.
  v.mixed = mixed; const keep = all.filter(x => !x.no.length).sort((a, b) => (a.total ?? Infinity) - (b.total ?? Infinity)), out = all.filter(x => x.no.length), top = v.sure ? Math.min(v.normal.mid, fresh?.cents ?? fresh ?? Infinity) : 0, odd = x => !!top && tooCheap(x.total, top, calm), low = v.sure ? keep.filter(x => odd(x) && (total == null || x.total < total * .985)) : [];
  return { v, odd, state: st, dist, cents, add, total, keep, low, cheaper: total == null ? [] : keep.filter(x => x.total != null && x.total < total * .985 && !low.includes(x)), out, used: use.length, counted: use.map(x => `${x.site}:${x.id}`) };
}
// Which ads are worth reading completely? The cheapest ones, because you would go there first, and the ones the normal price comes from.
export function toRead(r, sites, max) {
  const l = [...r.keep, ...r.out.filter(x => r.counted.includes(`${x.site}:${x.id}`))].filter(x => sites.includes(x.site)), counted = new Set(r.counted), first = l.slice(0, Math.ceil(max * .6)); return [...new Set([...first, ...l.filter(x => counted.has(`${x.site}:${x.id}`)), ...l])].slice(0, max).filter(x => !x.read);
}
export const homeOf = c => postcode(c.postcode, c.land);
// "Nieuwprijs was 299 euro", as the seller says it.
export function said(text) { const m = /(?:nieuwprijs|nieuw\s?prijs|nieuwwaarde|aankoopprijs|new price|neupreis|\brrp\b|\buvp\b|kost(?:te)?\s+nieuw|(?<!\b(?:als|weer) )nieuw\s+(?:gekocht\s+)?voor)\D{0,22}?(\d[\d.,]*)/i.exec(plain(text)); if (!m) return null; const n = +m[1].replace(/[.,]$/, '').replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.'); return n >= 10 && n < 50000 ? Math.round(n * 100) : null; }
// The new price from the Pricewatch: the cheapest of the same model that is really sold new. Not sold any more? Then the last price that is known, if you opened that page.
// A list does not say that a price is for a refurbished one. So a price of one or two shops, next to versions that nobody sells, does not count until you opened the page. Nor does one that is far below the others.
function pw(items, w) {
  const a = items.map(x => { const r = { ...read(x.title, { category: w.nas ? 'nas' : '' }) }, i = insides(`${x.title} ; ${x.spec ?? ''}`); r.cpu = i.cpu; r.ram = i.ram; const d = differs(w.nas && w.disks == null ? { ...w, disks: 0 } : w, r); return { ...x, d, ram: r.ram, size: r.storage, m: match(w, x.title) }; }).filter(x => x.m.level === 'exact' && !part(x.title, w));
  const gone = a.some(x => !x.seen && !(x.cents > 0) || x.seen && !x.cents), l = a.filter(x => x.cents > 0).map(x => x.cents).sort((x, y) => x - y), mid = l.length > 2 ? l[l.length >> 1] : 0;
  return a.map(x => ({ ...x, sure: x.cents > 0 && (x.seen || !(gone && x.shops > 0 && x.shops < 3) && x.cents >= mid * .6) }));
}
export function freshOf(items, w) {
  const a = pw(items, w), low = l => l.sort((x, y) => x.cents - y.cents)[0], late = l => l.sort((x, y) => (y.last.at ?? 0) - (x.last.at ?? 0))[0], same = a.filter(x => !x.d), one = low(same.filter(x => x.sure)); const open = (k, from) => w[k] == null && new Set(same.map(from).filter(Boolean)).size > 1, any = open('ram', x => w.comp ? x.ram : null) || open('storage', x => x.size); if (one) return { cents: one.cents, title: one.title, url: one.url, exact: !any, from: any };
  const old = late(same.filter(x => x.last)); if (old) return { cents: old.last.cents, at: old.last.at, old: true, title: old.title, url: old.url, exact: true };
  const other = low(a.filter(x => x.sure)); if (other && !(w.cpu || w.ram)) return { cents: other.cents, title: other.title, url: other.url, exact: false }; const was = late(a.filter(x => x.last)); return was ? { cents: was.last.cents, at: was.last.at, old: true, title: was.title, url: was.url, exact: false } : null;
}
// Which page has the last price? The version that looks most like the ad, and first the ones that nobody sells.
export function pageOf(items, w) { const n = x => (x.d ? x.d[2] ? 2 : 4 : 0) + (x.cents > 0 ? 1 : 0); return pw(items, w).filter(x => !x.seen && PWPAGE.test(x.url)).sort((x, y) => n(x) - n(y))[0]?.url ?? ''; }
export const PWPAGE = /^https:\/\/tweakers\.net\/pricewatch\/\d+\//;
