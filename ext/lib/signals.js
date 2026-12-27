// Things to look out for. Never an accusation: honest sellers do these things too. Every signal has a code, the words are in ui/i18n.js.
import { plain } from './model.js';
import { HOMEY, WEAR } from './words.js';
const OFF = '(?:niet|geen|nooit|no|not|kein|keine|nicht|zonder|liever geen)';
const T = [
  ['whatsapp', 2, /\b(whats\s?app|wats?app|whatsap|wapp|telegram|signal app)\b|\b(?:app|appje|appen)\b(?=.{0,20}(?:06|\+31|\+32|nummer))/],
  ['phone', 1, /(?:^|[^\d])(?:\+31|0031|\+32|0032)?[\s-]?0?6(?:[\s.-]?\d){8}(?!\d)|\bnul zes\b/],
  ['mail', 1, /[\w.+-]+\s?(?:@|\(at\)|\[at\])\s?[\w-]+\s?\.\s?(?:nl|com|be|net|de|eu|org)\b/],
  ['prepay', 2, /\b(?:alleen|enkel|uitsluitend|only|nur)\s+(?:na\s+)?(?:vooraf\s*betal\w*|vooruit\s*betal\w*|vooruitbetaling|prepay\w*|vorkasse)|\b(?:eerst|vooraf)\s+(?:het geld\s+)?(?:betalen|overmaken|overboeken)\b|\bverzend(?:en|ing)?\s+(?:pas\s+|alleen\s+)?na\s+(?:ontvangst\s+(?:van\s+)?)?(?:de\s+|het\s+)?(?:betaling|geld)|\bpay(?:ment)?\s+(?:first|upfront|in advance)\b/],
  ['request', 1, /\b(?:betaalverzoek|betaalverzoekje|tikkie|tikkies|payment request|betaallink|betaal link|payment link)\b/],
  ['friends', 2, /\b(?:paypal\s+(?:friends|vrienden|freunde)|friends\s*(?:&|and|en)\s*family|vrienden\s*(?:&|en)\s*familie|western union|moneygram|cadeaukaart\w*|gift\s?card\w*|paysafe\w*|bitcoin|crypto)\b/],
  ['nopickup', 1, new RegExp(`\\b(?:ophalen|afhalen|pick\\s?up|abholung)\\s+(?:is\\s+)?(?:helaas\\s+)?${OFF}\\s*(?:mogelijk|possible|moglich)?|\\b${OFF}\\s+(?:ophalen|afhalen|pick\\s?up)\\b|\\b(?:alleen|enkel|uitsluitend)\\s+verzend`)],
  ['abroad', 1, /\b(?:ik ben|zit|woon|werk|verblijf)\s+(?:momenteel\s+|nu\s+|tijdelijk\s+)?in het buitenland\b|\bcurrently abroad\b/],
  ['hurry', 1, /\b(?:moet vandaag weg|vandaag nog weg|snel beslissen|spoed\s?verkoop|act fast|wie het eerst komt)\b/],
];
const link = /https?:\/\/[^\s)]+|\bwww\.[^\s)]+/g;

export function signals(ad, v, now = Date.now()) {
  const p = plain(`${ad.title ?? ''} . ${ad.text ?? ''}`), out = [], s = ad.seller ?? {}, add = (code, weight, arg) => out.push({ code, weight, arg });
  const under = v?.ratio != null ? Math.round((1 - v.ratio) * 100) : 0; if (v?.kind === 'odd') add('cheap', 3, under);
  const months = s.since ? (now - s.since) / 2.63e9 : s.years != null ? s.years * 12 : null;
  const fresh = s.fresh || months != null && months < 3;
  if (fresh) add('newseller', 2); else if (months != null && months < 12) add('youngseller', 1);
  if (s.reviews === 0) add('noreviews', 1);
  if (s.reviews > 0 && s.rating != null && s.rating / (s.max || 5) < .8 && !s.percent) add('lowrating', 2, s.rating);
  if (s.percent != null && s.percent < 97) add('lowpercent', s.percent < 94 ? 2 : 1, s.percent);
  for (const [code, w, re] of T) {
    const m = re.exec(p); if (!m) continue; const before = p.slice(Math.max(0, m.index - 24), m.index);
    if (code !== 'nopickup' && new RegExp(`\\b${OFF}\\s+(?:\\w+\\s+){0,2}$`).test(before)) continue;
    add(code, w);
  }
  if (ad.shipping && ad.shipping.pickup === false && ad.shipping.send && ad.site !== 'ebay' && !out.some(x => x.code === 'nopickup')) add('nopickup', 1);
  if ((ad.text?.match(link) ?? []).some(u => !/marktplaats|tweakers|ebay|2dehands|2ememain|youtu/.test(u)) && !s.business) add('link', 1);
  if (ad.photos === 0) add('nophoto', 2); else if (ad.photos === 1 && ad.site !== 'ebay') add('onephoto', 1);
  if (ad.text != null && !ad.partial && ad.text.replace(/\s+/g, '').length < 40) add('short', 1);
  // Half price alone is just a good deal. Together with other things it does say something.
  if (v?.kind === 'good' && v.sure && v.ratio < .5 && out.reduce((n, x) => n + x.weight, 0) >= 4) add('cheap', 1, under);
  out.sort((a, b) => b.weight - a.weight);
  // Several together say more than one alone.
  const sum = out.reduce((n, x) => n + x.weight, 0); return { list: out, level: sum >= 6 || out.some(x => x.weight === 3) && sum >= 5 ? 2 : sum >= 3 ? 1 : 0 };
}
// Reassuring things.
export function pluses(ad) {
  const s = ad.seller ?? {}, out = [];
  if (s.reviews >= 5 && s.rating != null && s.rating / (s.max || 5) >= .9) out.push(['reviews', s.rating, s.reviews]); if (s.percent >= 98 && s.reviews >= 20) out.push(['percent', s.percent, s.reviews]);
  const y = s.years ?? (s.since ? Math.floor((Date.now() - s.since) / 3.156e10) : null); if (y >= 3) out.push(['years', y]); if (s.business) out.push(['business']); if (ad.protect) out.push(['protect']); if (ad.warranty) out.push(['warranty']);
  if (ad.shipping?.pickup && ad.site !== 'ebay') out.push(['pickup']); return out;
}
// What the ad does not say, and what you would like to know.
export function questions(ad, want, st) {
  const p = plain(`${ad.title ?? ''} ${ad.text ?? ''}`), q = [], has = re => re.test(p), name = plain(ad.title), POWER = /\b(elektrisch\w*|electric|led|accu|massage\w*|usb|verwarmd\w*|robot|bluetooth|sta-?op\w*)\b/;
  // A table has no charger and does not have to work.
  const quiet = !want?.base?.match(/^(iphone|ipad|galaxy)/) && !want?.nas && !want?.comp && !POWER.test(name) && (HOMEY.test(name) || HOMEY.test((ad.cat ?? '').replace(/[/-]/g, ' ')) || /^(huis-en-inrichting|kleding|boeken|antiek|sieraden|postzegels|verzamelen)/.test(ad.cat ?? '') && !/lamp|apparat|elektr/.test(ad.cat ?? '')), wear = WEAR.test(name), soft = /\b\w*(bank|bankstel|fauteuil|sofa|stoel|stoelen|kleed|tapijt|matras|boxspring|gordijn|gordijnen|knuffel|kussens?)\b/.test(name), big = /\b(?!nacht|tv|bijzet)\w*(tafel|bank|bankstel|kast|bed|boxspring|dressoir|tuinset|loungeset|eethoek|trampoline)\b/.test(name);
  if (!quiet && (st.level == null || !has(/\b(werkt|werkend|werkende|getest|working|works|tested|funktioniert|functioneert|functioneel)\b/) && st.level < 4)) q.push('works');
  if (st.level !== 4 && st.level !== 0 && !has(/\b(kras|krassen|krasjes|schade|gebruikssporen|beschadig\w*|scratch\w*|damage|kratzer)\b/)) q.push('damage');
  if (want?.nas && want.disks == null) q.push('disks');
  if (has(/\b(iphone|ipad|galaxy|telefoon|smartphone|laptop|macbook|e-?bike|elektrische fiets|dyson)\b|\b(?:accu|draadloze|steel)\s?stofzuiger\b/) && st.battery == null && st.level !== 4) q.push('battery');
  if (has(/\b(iphone|ipad|macbook|airpods|apple watch)\b/) && !has(/icloud/)) q.push('icloud');
  if (quiet && !has(/\b\d{2,3}\s?(?:x|bij|cm)\b|\bmaat\s?\w{1,4}\b|\b(?:afmeting\w*|maten)\b/) && !/\b\w*(boek|boeken|puzzel|servies)\b/.test(name)) q.push(wear ? 'fit' : 'size'); if (quiet && (soft || wear) && st.level !== 4 && !has(/\b(rookvrij|huisdier\w*|dierenvrij|niet gerookt)\b/)) q.push('smoke'); if (quiet && big && ad.shipping?.pickup !== false && !has(/\b(demonteer\w*|gedemonteerd|uit elkaar)\b/)) q.push('apart');
  if (!quiet && !has(/\b(oplader|lader|voeding|adapter|kabel|charger|netzteil|compleet|complete|accessoires)\b/) && /\d/.test(want?.base ?? '') && !/^(rtx|gtx|rx|\d)/.test(want.base)) q.push('complete');
  if (!has(/\b(bon|aankoopbewijs|factuur|receipt|invoice|rechnung|bonnetje)\b/) && !ad.warranty) q.push('receipt');
  if (!has(/\b(maanden|jaar oud|gekocht in|aangeschaft|bouwjaar|20[12]\d|jaren oud)\b/) && ad.age == null && st.level !== 4) q.push('age');
  if (ad.price?.kind === 'BID' || ad.price?.kind === 'NONE') q.unshift('price');
  return q.slice(0, 5);
}
