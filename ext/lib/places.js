// Distance, worked out on this computer. The postcode is never sent anywhere.
import { plain } from './model.js';
let data; const clean = s => plain(s).replace(/[^a-z0-9]+/g, ' ').trim();
const unpack = s => new Map(s.split(';').map(x => { const [k, a, b] = x.split(':'); return [k, [a / 100, b / 100]]; }));
export async function load(json) { if (!data) { const j = json ?? await (await fetch(new URL('../data/places.json', import.meta.url))).json(); data = { nl: unpack(j.nl), be: unpack(j.be), names: unpack(j.names) }; } return data; }
const ALSO = { 'den haag': 's gravenhage', 'den bosch': 's hertogenbosch', brussel: 'bruxelles', brussels: 'bruxelles', luik: 'liege', bergen: 'bergen nh', gent: 'gent', namen: 'namur', antwerp: 'antwerpen' };
// "1234 AB", "1234" or a Belgian "9000" with country be.
export function postcode(s, land = 'nl') { const m = /^\s*(\d{4})\s*([a-z]{2})?\s*$/i.exec(s ?? ''); if (!m || !data) return null; return (m[2] ? data.nl : data[land] ?? data.nl).get(m[1]) ?? null; }
export function town(s) { if (!data || !s) return null; const k = clean(s); return data.names.get(k) ?? data.names.get(ALSO[k] ?? '') ?? data.names.get(k.replace(/ (nb|lb|ov|gld|zh|nh|gn|fr|dr|ut|ze|fl)$/, '')) ?? null; }
export function km(a, b) { if (!a || !b) return null; const r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(x))); }
export const placeOf = ad => Number.isFinite(ad.lat) && Number.isFinite(ad.lon) && (ad.lat || ad.lon) ? [ad.lat, ad.lon] : postcode(ad.postcode, ad.land) ?? town(ad.place);
