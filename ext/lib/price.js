// What is it worth? Works with asking prices, so it always is an estimate.
export const money = c => c / 100;
// "€ 1.038,40", "€ 819,-", "EUR 116,99", "US $50.00", "£45".
export function toCents(s) {
  const m = /(?:^|[^\d.,])(\d{1,3}(?:[.\s\u00a0]\d{3})+(?:,(?:\d{1,2}|-+))?|\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:[.,](?:\d{1,2}|-+))?)(?!\d)/.exec(' ' + String(s ?? '').replace(/\u00a0/g, ' ')); if (!m) return null;
  let n = m[1].replace(/[,.]-+$/, '').replace(/\s/g, ''); const d = /([.,])(\d{1,2})$/.exec(n); const whole = (d ? n.slice(0, -d[0].length) : n).replace(/[.,]/g, '');
  const c = Math.round((+whole + (d ? +('0.' + d[2]) : 0)) * 100); return Number.isFinite(c) && c < 1e10 ? c : null;
}
// € 1 or € 12345: not a real price.
export const fake = c => c != null && (c <= 200 || /^(1234|12345|123456|1111|11111|111111|9999[0-9]?|99999\d*|999999|123123)$/.test(String(Math.round(c / 100))));
const median = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2 : null; };
const at = (s, q) => { const i = (s.length - 1) * q, l = Math.floor(i); return s[l] + (s[Math.min(l + 1, s.length - 1)] - s[l]) * (i - l); };

// The middle of the comparable ads, without the odd ones out.
export function normal(prices) {
  let a = prices.filter(x => x > 0); if (!a.length) return null; const m = median(a); if (a.length > 3) a = a.filter(x => x > m * .35 && x < m * 2.6);
  const s = a.sort((x, y) => x - y); return { mid: Math.round(median(s)), low: Math.round(at(s, .25)), high: Math.round(at(s, .75)), min: s[0], max: s.at(-1), n: s.length };
}
// Second hand is cheap, and that is the point. Only a price that hardly anyone would ask is worth a warning: for something of a hundred euros below a fifth, for dear things (where the cheating is) below a third. Little things are never suspicious. calm: furniture, prams, clothes and the like, that people just want to get rid of.
export const tooCheap = (c, mid, calm) => c != null && mid >= (calm ? 15000 : 6000) && c < (calm ? mid * .1 : mid * (mid >= 40000 ? .35 : mid >= 15000 ? .3 : .2));
// The verdict. ask: what you pay in cents, or null when you can only bid.
export function verdict({ ask, prices, fresh, state, calm }) {
  const n = normal(prices), out = { n: n?.n ?? 0, normal: n, fresh: fresh ?? null, ratio: null, sure: n ? n.n >= 5 ? 2 : n.n >= 3 ? 1 : 0 : 0, kind: 'unknown', why: [] };
  const worth = n?.mid ?? null;
  if (state === 0) { out.kind = 'broken'; out.why.push(['broken']); if (ask && worth) out.ratio = ask / worth; return out; }
  if (ask == null) { out.kind = worth ? 'bid' : 'unknown'; if (out.n > 2) out.offer = round(worth * .85); out.why.push([worth ? 'noprice' : 'nothing']); return out; }
  if (fresh && ask >= fresh * .97 && state !== 4) { out.kind = 'dear'; out.why.push(['abovenew']); }
  if (!worth) { if (fresh) { out.ratioNew = ask / fresh; if (out.kind !== 'dear') { out.kind = ask > fresh * .8 && state !== 4 ? 'dear' : 'unknown'; out.why.push([out.kind === 'dear' ? 'nearnew' : 'onlynew', Math.round((1 - ask / fresh) * 100)]); } } else out.why.push(['nothing']); return out; }
  // Asking more second hand than it costs new: then the others are something else, or dreaming. New is what counts.
  if (fresh && worth > fresh * 1.1 && out.kind !== 'dear') { out.ratio = ask / fresh; out.kind = tooCheap(ask, fresh, calm) ? 'odd' : ask > fresh * .8 && state !== 4 ? 'dear' : ask > fresh * .6 ? 'fair' : 'good'; out.why.push([out.kind === 'dear' ? 'nearnew' : 'undernew', Math.round((1 - ask / fresh) * 100)]); out.over = true; return out; }
  const r = out.ratio = ask / worth, pct = Math.round(Math.abs(1 - r) * 100);
  if (out.kind !== 'dear') out.kind = out.sure && tooCheap(ask, worth, calm) ? 'odd' : r <= .86 ? 'good' : r <= 1.13 ? 'fair' : 'dear';
  out.why.push([r < .97 ? 'below' : r > 1.03 ? 'above' : 'equal', pct]);
  if (fresh && !out.why.some(w => w[0] === 'abovenew') && ask > fresh * .8 && state !== 4) out.why.push(['closenew', Math.round((1 - ask / fresh) * 100)]);
  // One other ad says nothing yet, and with two "good deal" would promise too much.
  if (out.n === 1 && !(fresh && ask >= fresh * .97)) { out.kind = 'unknown'; out.why = [['single', worth]]; return out; }
  if (!out.sure) { out.why.push(['few', out.n]); out.weak = true; }
  if (out.sure && (r > 1.03 || out.kind === 'fair')) out.offer = round(Math.min(ask * .93, worth * .92));
  return out;
}
// A new one in a shop: is it cheaper new somewhere else, and what does second hand save? best: the lowest new price elsewhere, normal: what second hand usually costs.
export function shopVerdict({ ask, best, normal, n = 0 }) {
  const why = []; let kind = 'shop'; if (!(ask > 0)) return { kind, why: [['noprice']] };
  if (best > 0) { const p = Math.round((ask - best) / ask * 100); if (ask < best * .5) { kind = 'odd'; why.push(['odd', best]); } else if (ask <= best * 1.02) { kind = 'good'; why.push([ask < best * .98 ? 'under' : 'lowest', best]); } else { kind = ask <= best * 1.08 ? 'fair' : 'dear'; why.push(['above', best, p]); } }
  const least = best > 0 && kind !== 'odd' ? Math.min(ask, best) : ask; if (normal > 0 && n > 1) why.push(normal > least * 1.05 ? ['newer', normal] : normal < ask * .95 ? ['save', ask - normal, Math.round((1 - normal / ask) * 100)] : ['nosave']); if (!best) why.push(['nobest']); return { kind, why };
}
const round = c => { const e = c / 100, s = e < 50 ? 1 : e < 200 ? 5 : e < 1000 ? 10 : 25; return Math.max(1, Math.round(e / s) * s) * 100; };
