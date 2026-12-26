// Puts everything together: the ad, the results of the sites and your settings.
import { read, textDisks, match, part, differs, several, wanted, plain, COPY } from './model.js';
import { judgeState } from './state.js';
import { verdict, fake } from './price.js';
import { placeOf, postcode, km } from './places.js';

export const want = (ad, term) => {
  const own = ad ? read(ad.title, { category: ad.category, brand: ad.brand ?? ad.attrs?.find(a => /^(merk|brand|marke)$/i.test(a[0]))?.[1] }) : null; if (term == null) {
    // A title such as "Mooie NAS te koop" says little: then the product that the site itself linked to it, or the text.
    if (own && !own.base && ad.product) { const p = read(ad.product, { category: ad.category }); if (p.base) return { ...p, storage: own.storage ?? p.storage, disks: own.disks }; }
    if (own && !own.base && own.nas) { const p = read(String(ad.text ?? '').slice(0, 400), { category: ad.category, brand: own.brand }); if (p.base && /^(ds|rs|ts|tvs)\d/.test(p.base)) return p; }
    return withText(own, ad);
  }
  const w = read(term, { category: ad?.category }); if (!own) return w; if (own.nas) w.nas = true; const o = withText(own, ad); if (w.storage == null) w.storage = w.nas ? null : o.storage; if (w.disks == null && w.nas) w.disks = o.disks; return w;
};
// Disks and storage are often only in the text.
function withText(w, ad) {
  if (!w || !ad?.text) return w; if (w.nas && w.disks == null) w.disks = textDisks(ad.text);
  if (!w.nas && w.storage == null && ad.attrs) { const a = ad.attrs.find(x => /opslag|geheugen|capaciteit|speicher|storage|capacity/i.test(x[0]) && !/ram|werkgeheugen/i.test(x[0])); if (a) w.storage = read('x ' + a[1]).storage; } return w;
}
export function costs(x, c, dist) {
  const s = x.shipping ?? {}; if (!c.addShip || c.get === 'pickup' && s.pickup !== false) return 0; if (s.pickup && c.get !== 'send' && (dist == null || dist <= (c.radius || 50))) return 0; return s.cost > 0 ? s.cost : 0;
}
export const real = p => p && p.coin === 'EUR' && p.cents > 0 && !fake(p.cents) ? p.cents : null;

// Everything FairMark thinks about one search result.
export function weigh(x, w, c, home) {
  const m = match(w, x.title, x.text), st = judgeState(x), r = read(x.title, { category: w.nas ? 'nas' : '' }); if (w.nas && r.disks == null && x.text) r.disks = textDisks(x.text);
  const dist = km(home, placeOf(x)), price = real(x.price), add = costs(x, c, dist), kit = m.level === 'other' ? null : differs(w, r), words = c.skip.split(',').map(s => plain(s).trim()).filter(Boolean), p = plain(`${x.title} ${x.text}`), se = x.seller ?? {}, stars = se.percent != null ? se.percent / 20 : se.rating != null && se.reviews !== 0 ? se.rating / (se.max || 5) * 5 : null, no = [];
  const out = { ...x, match: m, state: st, dist, cents: price, add, total: price == null ? null : price + add, kit, stars, disks: r.disks, storage: r.storage, many: several(x.title), no };
  if (wanted(x.title)) no.push('wanted'); if (m.level === 'other') no.push('model'); if (c.noParts && part(x.title, w)) no.push('part'); if (COPY.test(plain(x.title)) && !COPY.test(plain(w.term))) no.push('copy'); if (out.many > 1 && !(several(w.term) > 1)) no.push('many');
  if (m.level === 'maybe' && !c.maybe) no.push('maybe'); if (kit && c.sameKit) no.push('kit');
  if (st.level === 0 && (c.noParts || c.minState > 0)) no.push('broken'); else if (st.level != null && st.level < c.minState) no.push('state');
  if (x.reserved && !c.reserved) no.push('reserved'); if (words.some(s => p.includes(s))) no.push('word');
  if (price != null && (c.minPrice && price < c.minPrice * 100 || c.maxPrice && out.total > c.maxPrice * 100)) no.push('price');
  if (x.country && !c.abroad) no.push('abroad'); if (c.radius && dist != null && dist > c.radius && !(c.sendFar && x.shipping?.send)) no.push('far');
  if (c.get === 'pickup' && x.shipping?.pickup === false || c.get === 'pickup' && x.site === 'ebay' && !x.shipping?.pickup || c.get === 'send' && x.shipping?.send === false) no.push('get');
  if (c.minRating && (stars == null ? !c.unknownSeller : stars < c.minRating)) no.push('seller');
  return out;
}
const usable = x => x.match.level === 'exact' && x.cents != null && !x.no.some(n => ['wanted', 'part', 'many', 'broken', 'copy'].includes(n)) && x.state.level !== 0 && x.state.level !== 1;

export function check({ ad, w, lists, c, fresh, home }) {
  const seen = new Set(ad?.id ? [`${ad.site}:${ad.id}`] : []), all = [];
  for (const x of lists) { const k = `${x.site}:${x.id}`; if (seen.has(k)) continue; seen.add(k); all.push(weigh(x, w, c, home)); }
  // The same ad on two sites, or twice on one, counts once for the price. The page of the ad itself does not count at all.
  const twice = new Set(), same = x => plain(x.title).replace(/\W/g, '') + ':' + x.cents + ':' + (x.seller?.id || plain(x.place)); let use = all.filter(usable).filter(x => { const k = same(x); if (twice.has(k)) return false; twice.add(k); return true; });
  const st = ad ? judgeState(ad) : null, tight = use.filter(x => !x.kit); let mixed = false; if (tight.length >= 3 || c.sameKit && tight.length) use = tight; else if (use.length > tight.length) mixed = true;
  // New next to new, and used next to used, as soon as there are enough of them.
  const alike = use.filter(x => st?.level === 4 ? x.state.level >= 3 : x.state.level !== 4); if (alike.length >= 3) use = alike;
  const dist = ad ? km(home, placeOf(ad)) : null, high = ad?.bids?.high ?? 0, cents = ad ? real(ad.price) && Math.max(real(ad.price), high) : null, add = ad ? costs(ad, c, dist) : 0, total = cents == null ? null : cents + add, v = verdict({ ask: ad?.type === 'shop' && !ad.used ? null : total, prices: use.map(x => x.total), fresh, state: st?.level });
  v.mixed = mixed; const keep = all.filter(x => !x.no.length).sort((a, b) => (a.total ?? Infinity) - (b.total ?? Infinity)), out = all.filter(x => x.no.length);
  return { v, state: st, dist, cents, add, total, keep, cheaper: total == null ? [] : keep.filter(x => x.total != null && x.total < total * .985), out, used: use.length };
}
export const homeOf = c => postcode(c.postcode, c.land);
// "Nieuwprijs was 299 euro", as the seller says it.
export function said(text) { const m = /(?:nieuwprijs|nieuw\s?prijs|nieuwwaarde|aankoopprijs|new price|neupreis|\brrp\b|\buvp\b|kost(?:te)?\s+nieuw|nieuw\s+(?:gekocht\s+)?voor)\D{0,22}?(\d[\d.,]*)/i.exec(plain(text)); if (!m) return null; const n = +m[1].replace(/[.,]$/, '').replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.'); return n >= 10 && n < 50000 ? Math.round(n * 100) : null; }
// The new price from the Pricewatch: the cheapest of the same model.
export function freshOf(items, w) {
  const a = items.filter(x => x.cents > 0).map(x => ({ ...x, m: match(w, x.title), r: read(x.title, { category: w.nas ? 'nas' : '' }) })).filter(x => x.m.level === 'exact' && !part(x.title, w)); if (!a.length) return null;
  const same = a.filter(x => !differs(w.nas && w.disks == null ? { ...w, disks: 0 } : w, x.r)), b = (same.length ? same : a).sort((x, y) => x.cents - y.cents)[0]; return { cents: b.cents, title: b.title, url: b.url, exact: same.length > 0 };
}
