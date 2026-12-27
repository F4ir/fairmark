// What is it really? Looks at everything a listing says: the category, the details, the title and the whole text.
// hard: certainly something else. soft: looks like it, and then the price has the last word. doubt: the right thing, but the price is not for exactly this one.
import { plain, tokens, isLens } from './model.js';
import { WITH } from './words.js';

const L1 = { boeken: 'book', 'cd-s-en-dvd-s': 'disc', 'diensten-en-vakmensen': 'service', vacatures: 'service', 'contacten-en-berichten': 'service', 'tickets-en-kaartjes': 'ticket', 'huizen-en-kamers': 'service', vakantie: 'service', 'postzegels-en-munten': 'collect' };
const ACC = /accessoire|hoesjes|onderdelen|toebehoren|benodigdheden|benodigheden|opladers|laders|kabels|batterijen|accu-s|screenprotector|handleidingen|behuizingen|koeling|printerbenod/, GAME = /^games(-|$)/;
const isAcc = c => ACC.test((c ?? '').split('/')[1] ?? '') || /^auto-onderdelen/.test(c ?? '');
const BOOK = /\b(boek|boeken|boekje|studieboek|leerboek|handboek|paperback|hardcover|handbook|user guide|tijdschrift|tijdschriften|magazine|brochure|catalogus|folder|e-?book(?![\s-]*(?:reader|lezer))|beginners? guide|beginner's guide|stripboek|kalender)\b/, ISBN = /\bisbn\b|\b97[89][- ]?(?:\d[- ]?){9}\d\b/, BOOKTEXT = /\b(dit|het|een) (boek|studieboek|tijdschrift)\b|\bpaperback\b|\bhardcover\b|\bauteur\s*(\/|:)|\buitgever(ij)?\s*:/;
const PRINT = /\b(poster|posters|ansichtkaart|wanddecoratie|sleutelhanger|knuffel|t-?shirt|mok|mokken|puzzel|schaalmodel|miniatuur|modelauto|speelgoed\w*|pop figuur|funko|dummy|decal|decals|keychain|plush)\b/;
const SERVICE = /\b(reparatie|reparaties|repareren|reparatieservice|repair|repairs|verhuur|te huur|huren|inkoop(?!\s*(?:en|&|\/|\+)\s*verkoop)|wij kopen|ik koop|cursus|workshop|ombouwen|modden|jailbreaken|installeren|data ?recovery|unlocken)\b/, DIGITAL = /\b(account|accounts|activatiecode|downloadcode|digitale? (?:code|game|versie|download)|licentie|licentiecode|product ?key|cd-?key|giftcard|cadeaukaart|abonnement(?![\s-]?vrij)|voucher)\b/;
const BOX = /\b(?:lege|leeg) (?:doos|verpakking)\b|\bempty box\b|\bboite\s+(?:vide|seule|uniquement)\b|\bnur\s+(?:die\s+|der\s+)?(?:ovp|verpackung|karton)\b|\bohne\s+(?:handy|gerat|konsole|kamera)\b|\bbox only\b|\b(?:alleen|enkel|betreft)\s+(?:nog\s+)?(?:de |een |het )?(?:lege )?(?:originele )?(?:doos|verpakking|hoes|hoesje|behuizing|handleiding|oplader|lader|adapter|afstandsbediening|controller)\b(?!\s*(?:is|was|zijn|moet|kan|kon|heb|hebben|doet|werkt|werkte|kwijt|ligt|hoort|vertoont|mist|ontbreekt|heeft|niet|geopend|open|zit|staat|beschadigd|en|ontbrak))/;
// "Zonder telefoon" only says something when a phone is what you want.
const WHO = [[/telefoon|toestel|phone/, /iphone|galaxy|samsung|pixel|oneplus|xiaomi|huawei|motorola|telefoon|fairphone/], [/console|spelcomputer/, /playstation|xbox|nintendo|switch|steam|wii|console/], [/laptop/, /laptop|macbook|thinkpad|latitude|elitebook|probook|zenbook|vivobook|ideapad/], [/camera/, /\b(eos|canon|nikon|sony|fuji\w*|gopro|lumix|camera|leica|olympus)\b/], [/tablet/, /ipad|tab|tablet/], [/horloge/, /watch|garmin|fitbit|horloge/], [/raspberry|board/, /raspberry/]];
const NAKED = /\b(?:zonder|exclusief|excl\.?|geen)\s+(?:de\s+|het\s+|een\s+)?(?:telefoon|toestel|console|laptop|camera|tablet|horloge|raspberry(?:\s+pi)?(?:\s+\d)?|apparaat|spelcomputer)\b(?!\s*(?:hoes|tas|lader|bescherm))|\b(?:telefoon|toestel|console|laptop|camera|tablet|horloge|raspberry(?:\s+pi)?(?:\s+\d)?|apparaat|spelcomputer)\s+(?:is\s+|zit\s+|wordt\s+)?(?:er\s+)?niet\s+(?:inbegrepen|bij(?:geleverd)?\b|meegeleverd)|\b(?:phone|device|console|board|raspberry pi)\s+(?:is\s+)?not included\b/;
const PARTS = 'hoes|hoesje|hoesjes|case|cover|behuizing|kast|houder|standaard|beugel|kabel|adapter|oplader|lader|voeding|voedingsadapter|accu|batterij|screenprotector|scherm|bandje|strap|onderdelen|onderdeel|accessoire|accessoires|uitbreiding|module|hat|dock|tas|filter|filters|borstel|koeler|ventilator|lens|zonnekap|spel|game|controller|toetsenbord|board|kit';
const SET = /\b(starters?[\s-]*(?:set|kit|pakket)\w*|start(?:set|kit|pakket)|(?:complete|compleet|full|desktop|full complete)\s+(?:\w+\s+)?(?:set|kit|pakket)|(?:set|kit)\s+compleet|setje|bundel|bundle|mega ?pakket|combi ?deal|creator kit|fly more|upgrade\s?kit)\b|(?:\+|&|\ben|\bmet|\binclusief|\bincl\.?)\s+(?:\w+\s){0,2}?(?:watch|buds|airpods|ipad|iphone|macbook|tablet|laptop|monitor|televisie|psvr\d?|vr2)\s?\d*\b/;
const FROM = /\b(?:vanaf|v\.a\.|prijzen vanaf|starting at)\s*(?:€|eur)?\s*\d/, MANY = /\b(?:verschillende|diverse|meerdere|andere)\s+(?:\w+\s+)?(?:varianten|variant|uitvoeringen|modellen|versies|maten|opslag\w*|geheugen\w*|kleuren|types|soorten)\b|\bkeuze uit\b/;
// "Nieuwprijs 800" is not what is asked for it.
const ASKED = /(?<!\b(?:nieuw|nieuwe|winkel|originele|orginele|oude|aanschaf|aankoop|huidige|normale|normaal|gemiddelde|officiele|advies|reguliere|catalogus|verkoop|in de|was de|was)\s)\b(?:vraagprijs|richtprijs|prijs|vaste prijs|ik vraag|vragen er|vraag er|weg voor|voor slechts)\s*(?:is|nu|er|nog|:|van)*\s*(?:€|eur|euro)?\s*(\d{1,5}(?:[.,]\d{3})?(?:,\d{2})?)(?!\s*(?:%|gb|tb|stuks|x\b|km|cm|mm|jaar|dagen|weken|\d))/;
const spaced = b => b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/([a-z])(\d)/g, '$1[\\s-]?$2'), said = (r, mine, p) => { const m = r.exec(p); return !!m && !r.test(mine); };
// Only when it is what is for sale, and not something that comes with it.
const loose = (r, title) => { const m = r.exec(title); if (!m) return false; return !tokens(title.slice(0, m.index)).slice(-6).some(x => WITH.test(x)); };

// What sort of thing is this listing, as far as it says so itself?
export function sort(x) {
  const l = L1[(x.cat ?? '').split('/')[0]]; if (l) return l; const t = plain(x.title), p = plain(x.text).slice(0, 1500);
  if (ISBN.test(t) || (x.attrs ?? []).some(a => /^(isbn|author|auteur)/i.test(a[0])) || loose(BOOK, t) && !/\b(boekenkast|boekenplank|boekensteun)/.test(t) || ISBN.test(p) && BOOKTEXT.test(p)) return 'book'; return '';
}
// What are you looking for? From the page itself, the words you typed, or else from what most of the results are.
export function sought(ad, w, near) {
  const own = ad ? sort(ad) : sort({ title: w.term }), game = x => GAME.test((x.cat ?? '').split('/')[1] ?? ''); if (own) return own; if (ad?.cat) return game(ad) ? 'game' : isAcc(ad.cat) ? 'acc' : ''; if (near.length > 2 && near.filter(game).length > near.length * .6) return 'game'; if (near.length > 3 && near.filter(x => isAcc(x.cat)).length > near.length * .7) return 'accs'; const least = ad ? 3 : 2; const n = new Map(); for (const x of near) { const s = sort(x); n.set(s, (n.get(s) ?? 0) + 1); } const [k, c] = [...n].sort((a, b) => b[1] - a[1])[0] ?? ['', 0]; if (near.length > least && c > near.length * (ad ? .75 : .6)) return k;
  // "Harry Potter en de steen der wijzen" is a book, a film and a game. Then all of them may stay.
  const loose = ['book', 'disc', 'collect'].reduce((a, s) => a + (n.get(s) ?? 0), 0); return !w.base && loose > 3 && loose > near.length * .3 ? 'any' : '';
}
export function look(x, w, kind = '') {
  const t = plain(x.title), p = plain(x.text), mine = plain(w.term + ' ' + (w.tokens ?? []).join(' ')), all = t + ' . ' + p, is = sort(x), out = { hard: '', soft: '', doubt: '', set: false }, sub = (x.cat ?? '').split('/')[1] ?? '';
  if (is && is !== kind && !(kind === 'any' && /^(book|disc|collect)$/.test(is))) return { ...out, hard: is }; if (kind === 'game' && /^spelcomputers-/.test(sub)) return { ...out, hard: 'thing' }; if (kind && !/^(any|game|accs?)$/.test(kind) && !is && x.cat && !/^(verzamelen|antiek)/.test(x.cat)) return { ...out, hard: 'thing' };
  if (said(SERVICE, mine, t) && loose(SERVICE, t)) return { ...out, hard: 'service' }; if (said(DIGITAL, mine, t) && loose(DIGITAL, t)) return { ...out, hard: 'digital' }; if (said(PRINT, mine, t) && loose(PRINT, t)) return { ...out, hard: 'print' };
  if (!w.extra) {
    if (!/\b(doos|verpakking|box)\b/.test(plain(w.term)) && said(BOX, mine, all)) return { ...out, hard: 'box' }; const no = NAKED.exec(all)?.[0], who = no && WHO.find(y => y[0].test(no)); if (no && (who ? who[1].test(mine) && !isLens(w.base) : /apparaat|device/.test(no))) return { ...out, hard: 'without' };
    if (kind === 'acc') { if (x.cat && !isAcc(x.cat) && !w.words?.length) out.soft = 'whole'; } else if (isAcc(x.cat) && kind !== 'accs') out.soft = 'acc'; else if (GAME.test(sub) && kind !== 'game' && kind !== 'any') out.soft = 'game';
    if (!out.soft && w.base && !/^acc/.test(kind)) { const m = new RegExp(`(?<!(?:met|incl|inclusief|inkl|plus|en|extra|gratis|originele|\\+|&|,)\\s(?:\\w+\\s){0,2})\\b(?:${PARTS})\\b[^.,;:!?\\n]{0,40}\\b(?:voor|for|geschikt|passend|compatible|compatibel)\\b[^.,;:!?\\n]{0,30}\\b${spaced(w.base)}`).exec(p.slice(0, 400)); if (m) out.soft = 'forit'; }
  }
  if (!SET.test(mine) && SET.test(t)) out.set = true;
  // "DHP484 + DTD172": two machines for one price.
  if (/^[a-z]{2,4}\d{3,4}/.test(w.base ?? '')) { const l = tokens(x.title); if (l.some((y, i) => /^[a-z]{2,4}\d{3,4}[a-z]?$/.test(y) && !y.startsWith(w.base) && l.slice(Math.max(0, i - 2), i).some(z => WITH.test(z) && !/^(voor|zonder)$/.test(z)))) out.set = true; }
  if (!w.nas) { const s = [...t.matchAll(/\b(\d+)\s?(gb|tb)\b(?!\s*(?:ssd|hdd|nvme|ram|ddr|micro|sd\b|usb))/g)].map(m => +m[1] * (m[2] === 'tb' ? 1000 : 1)), lo = new Set(s.filter(v => v <= 24)), hi = new Set(s.filter(v => v >= 32)); const row = /\b(\d{2,4})(?:\s?(?:gb|tb))?\s?[\/|,]\s?(\d{2,4})\s?(?:gb|tb)\b/.exec(t); if (row && !w.comp && +row[1] >= 32 && +row[2] >= 32 && row[1] !== row[2]) { hi.add(+row[1]); hi.add(+row[2]); } if (lo.size > 1 && !hi.size && (w.pi || lo.size > 2) || hi.size > 1 && !/\b(ssd|hdd|nvme|schijf|disk)\b/.test(t) && !w.comp) out.doubt = 'versions'; }
  if (!out.doubt && (FROM.test(t) || FROM.test(p) && MANY.test(p))) out.doubt = 'from';
  const c = x.price?.cents, a = ASKED.exec(p); if (!out.doubt && c > 0 && a) { const v = Math.round(+a[1].replace(/[.](?=\d{3})/g, '').replace(',', '.') * 100); if (v > c * 1.7 && v < c * 200) out.doubt = 'asks'; }
  return out;
}
