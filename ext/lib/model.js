// Which product is this, and is that other ad about the same one?
import { BRANDS, STOP, COLORS, GENERIC, VARIANT, GLUED, PART, SOFTPART, WITH, FOR } from './words.js';

export const plain = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘`´]/g, "'").replace(/ß/g, 'ss');
const UNIT = /^(gb|tb|mb|gig|terabyte|gigabyte|mhz|ghz|hz|w|watt|v|volt|mah|ah|inch|inches|zoll|"|mm|cm|m|km|kg|gr|gram|l|liter|ltr|fps|mp|megapixel|bit|jaar|jaren|maanden|maand|weken|dagen|years|year|jahre|euro|eur|x|st|stuks|stk|pcs|bay|bays|baai|core|cores|kerne|personen|persoons|delig|rpm|tpm|port|ports|poorts|ports|%)$/;
const SPEC = /^(\d+([.,]\d+)?(gb|tb|mb|gig|mhz|ghz|hz|w|watt|v|volt|mah|ah|inch|zoll|mm|cm|km|kg|gr|l|liter|fps|mp|bit|st|bay|core|rpm|jaar|%|"|e|de|ste|nd|rd|th)|\d+x\d+(x\d+)?|\d{1,3}[xk]|x\d+|\d+[.,]\d+)$/;
const YEAR = /^(19[5-9]\d|20[0-4]\d)$/;

// One name for things people write in different ways.
const same = s => s
  .replace(/\bplay\s*station\b/g, 'playstation').replace(/\bps\s?-?([1-5])\b/g, 'playstation $1').replace(/\bplaystation([1-5])\b/g, 'playstation $1')
  .replace(/\bair\s+pods?\b/g, 'airpods').replace(/\bmac\s+book\b/g, 'macbook').replace(/\bi\s+phone\b/g, 'iphone').replace(/\bmark\s+(i{1,3}|iv|[2-5])\b/g, (_, n) => ' mk' + ({ i: 1, ii: 2, iii: 3, iv: 4 }[n] ?? n))
  .replace(/\b(\d)(?:nd|rd|th|e|de|st)\s+(?:gen(?:eration|eratie)?|generatie)\b/g, ' gen$1 ').replace(/\bgen(?:eration|eratie|\.)?\s*([1-9])\b/g, ' gen$1 ')
  .replace(/\bseries\s+([xs])\b/g, 'series$1').replace(/\bxbox\s+one\s+([xs])\b/g, 'xbox one$1').replace(/\bryzen\s+[3579]\s+(?=\d{4})/g, 'ryzen ')
  .replace(/\bdisk\s*station\b/g, 'diskstation').replace(/\bdisk\s+less\b/g, 'diskless').replace(/(\d)\s+\+(?=\s*$|\s*[,(-]|\s+(?:nas|diskstation|diskless|met|zonder|incl\w*|excl\w*|with|without|mit|ohne|server)\b)/g, '$1+').replace(/(\d)\s+plus\b/g, '$1+');

export function tokens(title) {
  const raw = same(plain(title)).replace(/(\d),(\d)/g, '$1.$2').replace(/€\s*[\d.,]+-?/g, ' ').replace(/&amp;/g, '&');
  return (raw.match(/[a-z0-9][a-z0-9.+"%]*|\+|&/g) ?? []).map(t => t.replace(/\.+$/, '').replace(/^\+(.)/, '$1')).filter(Boolean)
    .flatMap(t => /^[a-z]+\+[a-z]/.test(t) ? t.split('+') : [t]);
}
const isSpec = (t, i) => SPEC.test(t[i]) || YEAR.test(t[i]) || UNIT.test(t[i]) && i > 0 && /^\d+([.]\d+)?$/.test(t[i - 1]) || /^\d+([.]\d+)?$/.test(t[i]) && UNIT.test(t[i + 1] ?? '');

function suffix(s) {
  const out = []; let r = s; while (r) { const g = GLUED.find(x => r.startsWith(x)); if (!g) { out.push(VARIANT.get(r) ?? '~' + r); break; } g === 'promax' ? out.push('pro', 'max') : out.push(VARIANT.get(g) ?? g); r = r.slice(g.length); }
  return out;
}
// ds214play is ds214 + play, but 1000xm4 stays whole.
const split = c => { const m = /^([a-z]*\d+)([a-z+]*)$/.exec(c); return m ? { base: m[1], vars: suffix(m[2]) } : { base: c.replace(/\++$/, ''), vars: /\+$/.test(c) ? ['+'] : [] }; };
// The words right after the model: "13 Pro Max", "214 play".
function after(t, i) {
  const v = []; for (; i < t.length; i++) { if (/^gen\d$/.test(t[i])) v.push(t[i]); else if (t[i] === '+') break; // a plus on its own means "and"
     else if (VARIANT.has(t[i])) v.push(VARIANT.get(t[i])); else if (/^([45]g|disc|diskstation|edition|\d+(gb|tb))$/.test(t[i]) || COLORS.has(t[i])) continue; else break; } return v;
}
const uniq = a => [...new Set(a)].sort();
const eq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

export function sizes(title, nas) {
  const s = plain(title).replace(/(\d),(\d)/g, '$1.$2'); let total = 0, ram = 0, best = 0; const taken = [];
  for (const m of s.matchAll(/(?:(\d{1,2})\s*(?:x|\*|stuks|st\.?|maal)\s*)?(\d+(?:\.\d+)?)\s*(tb|gb|tera\w*|giga\w*)\b/g)) {
    const n = +(m[1] ?? 1), gb = +m[2] * (m[3][0] === 't' ? 1000 : 1), around = s.slice(m.index + m[0].length, m.index + m[0].length + 14), before = s.slice(Math.max(0, m.index - 12), m.index);
    if (/^\s*(gb\s*)?(ram|ddr|gddr|geheugen|werkgeheugen|memory|lpddr|arbeitsspeicher|vram|sdram)/.test(around) || /(ram|ddr\d?|geheugen|memory)\s*:?\s*$/.test(before) && !/\d\s*gb\s*(ram|ddr\d?|geheugen|memory)\s*$/.test(before)) { ram ||= gb; continue; }
    if (nas && gb < 60 && gb > 0) { ram ||= gb; continue; }
    taken.push(gb); total += n * gb; best = Math.max(best, gb);
  }
  return { total, best, ram, any: taken.length > 0 };
}
const NAS = /\b(nas|synology|qnap|diskstation|terramaster|drobo|asustor|rackstation)\b/, NODISK = /\b(zonder|excl(?:usief|\.)?|exclusive|no|geen|without|ohne|w\/o|sans|senza)\s+(?:de\s+|enige\s+|harde\s*|hard\s*)?(?:schij\w*|hdd'?s?|disks?|disk\s?drives?|drives?|festplatten?|hd'?s?|harddisks?|dischi)\b|\bdiskless\b|\b0\s?gb\b|\bleeg\b|\bleergehause\b|\bbehuizing\b|\bbare\b|\bohne\s+hdd/;

// Disks in a longer text: only when it says that they are there, or that they are not.
export function textDisks(text) {
  const p = plain(text).slice(0, 2500); if (NODISK.test(p.replace(/\b(leeg|behuizing|bare)\b/g, ' '))) return 0;
  const m = /\b(?:incl(?:usief|\.)?|inkl(?:usive|\.)?|met|with|mit|including|plus|bevat|voorzien van|er zitten|zitten)\s+(?:de\s+|er\s+)?((?:\w+\s+){0,3}?(?:\d{1,2}\s*(?:x|\*|stuks)\s*)?\d+(?:[.,]\d+)?\s*(?:tb|tera\w*))/.exec(p); return m ? sizes(m[1], true).total || null : null;
}
// What an ad offers, read from its title (and a bit of its text).
export function read(title, more = {}) {
  const t = tokens(title), p = plain(title), nas = NAS.test(p) || /\bnas\b/.test(plain(more.category));
  const brandAt = t.findIndex(x => BRANDS.has(x)); let brand = brandAt >= 0 ? t[brandAt] : '';
  if (!brand && more.brand && BRANDS.has(plain(more.brand))) brand = plain(more.brand);
  let base = '', vars = [], from = -1, to = -1, number = false, pre = [];
  const word = x => /^[a-z]{1,14}$/.test(x ?? '') && !STOP.has(x) && !COLORS.has(x) && !UNIT.test(x) && !VARIANT.has(x) && !PART.test(x);
  const fam = i => /^\dx$/.test(t[i]) && i > 0 && (/^(fenix|quatix|tactix|epix|instinct|forerunner)$/.test(t[i - 1]) || word(t[i - 1]) && VARIANT.has(t[i + 1]) && t[i + 1] !== '+');
  const code = i => fam(i) || /\d/.test(t[i]) && /[a-z]/.test(t[i]) && !isSpec(t, i) && !GENERIC.test(t[i]) && !/^gen\d$/.test(t[i]) && !/^mk\d$/.test(t[i]);
  for (let i = 0; i < t.length && !base; i++) {
    let c = '', a = i, b = i;
    if (/^i[3579]$/.test(t[i]) && /^\d{4,5}[a-z]*$/.test(t[i + 1] ?? '')) { c = t[i + 1]; b = i + 1; }
    else if (code(i)) { c = t[i]; if (/^\d/.test(c) && i && (/^[a-z]{1,4}$/.test(t[i - 1]) || /^\d{1,2}[a-z]{1,2}$/.test(c)) && word(t[i - 1]) && !BRANDS.has(t[i - 1])) { c = t[i - 1] + c; a = i - 1; } }
    else if (/^\d{1,5}\+?$/.test(t[i]) && !isSpec(t, i) && i && (word(t[i - 1]) && (!BRANDS.has(t[i - 1]) || /^(playstation|airpods)$/.test(t[i - 1])) || i > 1 && t[i - 1].length > 2 && VARIANT.has(t[i - 1]) && word(t[i - 2]))) { c = t[i - 1] + t[i]; a = i - 1; }
    if (!c || c.length < 2) continue;
    const s = split(c); base = s.base; from = a; to = b; vars = uniq([...s.vars, ...after(t, b + 1)]);
    // "MacBook Air M1": here the word in front belongs to the model too.
    pre = t.slice(0, a).filter((x, k) => k && x.length > 1 && VARIANT.has(x) && word(t[k - 1]) && !BRANDS.has(x)).map(x => VARIANT.get(x));
  }
  // Lego counts in set numbers, wherever they are in the title.
  if (brand === 'lego') { const i = t.findIndex(x => /^\d{4,6}$/.test(x) && !YEAR.test(x)); if (i >= 0) { base = t[i]; from = to = i; vars = []; pre = []; number = true; } }
  // A bare number after a brand: "Samsung 970 Evo", "Lego 75192".
  if (!base) for (let i = 1; i < t.length; i++) if (/^\d{3,6}\+?$/.test(t[i]) && !isSpec(t, i) && BRANDS.has(t[i - 1])) { const s = split(t[i]); base = s.base; from = to = i; number = true; vars = uniq([...s.vars, ...after(t, i + 1)]); break; }
  const names = uniq(t.filter((x, i) => word(x) && (i < from || from < 0) && !(i >= from && i <= to)).slice(0, 5));
  const words = base ? [] : t.filter((x, i) => (word(x) || VARIANT.has(x) && i > 0 && (word(t[i - 1]) || VARIANT.has(t[i - 1])) && x.length > 1 || /^gen\d$/.test(x)) && !isSpec(t, i)).slice(0, 4);
  const term = say({ t, brand, brandAt, base, vars, names, words, number, from, to, pre });
  const z = sizes(title, nas), nodisk = nas && NODISK.test(p);
  return { term, brand, base, vars, pre, names, words, number, nas, storage: nas ? null : z.best >= 16 ? z.best : null, disks: nas ? nodisk && !(z.total >= 60) ? 0 : z.total >= 60 ? z.total : null : null, tokens: t };
}

// How people would type it in a search box.
const NICE = { iphone: 'iPhone', ipad: 'iPad', imac: 'iMac', macbook: 'MacBook', airpods: 'AirPods', playstation: 'PlayStation', gopro: 'GoPro', oneplus: 'OnePlus', thinkpad: 'ThinkPad', ii: 'II', iii: 'III', iv: 'IV', oled: 'OLED', se: 'SE', xl: 'XL', xt: 'XT', xtx: 'XTX', fe: 'FE', nas: 'NAS', seriesx: 'Series X', seriess: 'Series S', onex: 'One X', ones: 'One S', ti: 'Ti' };
const CAPS = /^(hp|lg|aeg|jbl|jvc|kef|tcl|dji|aoc|msi|ibm|htc|sram|smeg|qnap|eos|rtx|gtx|rx|qc|wh|wf|ssd|gpu|cpu)$/;
const nice = w => NICE[w] ?? (/^gen\d$/.test(w) ? w.slice(3) : CAPS.test(w) || /\d/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1));
function say({ t, brand, brandAt, base, vars, names, words, number, from, to, pre }) {
  if (!base) return [...(brand && !words.includes(brand) ? [brand] : []), ...words].map(nice).join(' ');
  const out = [], kind = /^(nas|diskstation|server|serveur|netwerkschijf|laptop|telefoon|smartphone|computer|pc|draadloze|koptelefoon|camera|videokaart|gpu|nieuwste|console|spelcomputer|core)$/;
  // The maker of a video card hardly matters for the price of the chip.
  if (brand && !(from <= brandAt && brandAt <= to) && !/^(rtx|gtx|rx)\d/.test(base)) out.push(brand);
  if (!number && base.length < 6) { const n = t.slice(0, from).filter(x => names.includes(x) && x !== brand && !kind.test(x)).slice(-1); out.push(...n); }
  out.push(...t.slice(0, from).filter(x => pre.includes(VARIANT.get(x)) && x.length > 1));
  const core = t.slice(from, to + 1), glue = core.length === 2 && /^(ds|rs|ts|tvs|wh|wf|rt|xm|qc|hd|sm|gt)$/.test(core[0]) ? [core.join('')] : core; out.push(...glue);
  let s = [...new Set(out)].map(nice).join(' ').replace(/^(.*\d)([A-Z]{3,})$/, (m, x, y) => GLUED.includes(y.toLowerCase()) ? x + y.toLowerCase() : m).replace(/^((?:RTX|GTX|RX) ?\d+)(TI|XTX?)$/, (m, x, y) => x + ' ' + nice(y.toLowerCase())).replace(/(\d)([A-Z]+)$/, (m, x, y) => /^(A|SE)$/.test(y) ? x + y.toLowerCase() : m);
  const has = split(core.join('').replace(/^i[3579](?=\d{4})/, '')).vars;
  for (const v of after(t, to + 1)) if (!has.includes(v)) s += v === '+' ? /\d$/.test(s) ? '+' : ' Plus' : /^i{2,3}$|^iv$/.test(v) && t.some(x => /^mk\d$/.test(x)) ? ' Mark ' + nice(v) : ' ' + nice(v);
  return s;
}

// Not the product, but something that belongs with it.
export function part(title, want) {
  const t = tokens(title), mine = new Set(want?.tokens ?? []), at = where(t, want); let linked = false;
  const p = plain(title);
  if (/\b(lege doos|alleen de? ?doos|alleen de verpakking|empty box|box only|only box|nur ovp|leere? (ovp|box|karton)|doos zonder)\b/.test(p) || /(?<!\b(?:in|met|incl|inclusief|en|originele|orginele|with|de|mit|geseald|gesealde|dichte|nieuwe|ongeopende|\+|&)\s)\b(?:doos|doosje|verpakking|box)\s*$/.test(p) && at.length && t.length < at.at(-1) + 6 && !mine.has('box')) return 'box';
  for (let i = 0; i < t.length; i++) {
    if (WITH.test(t[i])) { linked = true; continue; }
    if (FOR.test(t[i]) && i > 0 && at.some(a => a > i && a - i < 5)) { if (!t.slice(0, i).some(x => mine.has(x) && !STOP.has(x) && !BRANDS.has(x))) return 'part'; }
    if (!PART.test(t[i]) || mine.has(t[i])) continue;
    if (want?.nas && /^(behuizing|case)$/.test(t[i])) continue;
    if (linked) continue;
    const first = at.length ? at[0] : -1;
    if (SOFTPART.test(t[i]) && first >= 0 && i > first + 4) continue;
    if (/^(kapot|gebarsten|barst|barstje|stuk|defect|vervangen|kras|krassen|broken|cracked|replaced|\d+(?:%|hz)?|goed|nieuw)$/.test(t[i + 1] ?? '') || i && /^(nieuwe|goede|new|neuer|neue|\d{2,3}%)$/.test(t[i - 1]) && first >= 0 && first < i) continue;
    if (SOFTPART.test(t[i]) && /^\d/.test(t[i - 1] ?? '') && !(at.some(a => i - 1 >= a && i - 1 <= a + 1) && want?.base.endsWith(t[i - 1]))) continue;
    return 'part';
  }
  if (/\b(alleen|enkel|only|nur|losse?)\s+(het |de |the )?(moederbord|scherm|behuizing|case|voeding|gehause|front)/.test(p) && !want?.nas) return 'part';
  return '';
}
// Places in a title where the model starts, with everything that is stuck to it.
function hits(t, want) {
  const out = []; if (!want?.base) return out;
  for (let i = 0; i < t.length; i++) for (let n = 1; n <= 3 && i + n <= t.length; n++) {
    const c = t.slice(i, i + n).join(''); if (!c.startsWith(want.base)) { if (!want.base.startsWith(c)) break; continue; }
    const rest = c.slice(want.base.length); if (!/^[a-z+]*$/.test(rest) || n > 1 && rest && !/\d/.test(t[i + n - 1])) break;
    out.push({ at: i, vars: uniq([...suffix(rest), ...after(t, i + n)]) }); break;
  }
  return out;
}
const where = (t, want) => { if (want?.base) return hits(t, want).map(h => h.at); const w = want?.words ?? []; const i = t.findIndex(x => w.includes(x)); return i < 0 ? [] : [i]; };
const label = (want, vars) => ((/^[a-z]{1,3}\d/.test(want.base) ? want.base.toUpperCase() : want.base) + vars.map(v => v === '+' ? '+' : v.startsWith('~') ? v.slice(1) : ' ' + v).join('')).replace('max pro', 'pro max').replace(/^([a-z]{4,})(\d)/, '$1 $2');

// exact, maybe or other. With the reason, so the user can check it.
// A video card or processor that sits in a whole computer is another thing.
const CHIP = /^(rtx|gtx|rx|ryzen|threadripper|\d{4,5}[a-z]{0,2}$)/, WHOLE = /\b(\w*pc'?s?|\w*laptop|desktop|computer|notebook|workstation|macbook|systeem|gamesysteem|gamebak|rig|omen|legion|barebone|setup)\b/;
export const COPY = /\b(replica|namaak|nep|fake|kloon|clone|lepin|imitatie|dupe|nachbau|1:1)\b/;
export function match(want, title, text = '') {
  const t = tokens(title);
  if (want.base && !want.number && CHIP.test(want.base) && (WHOLE.test(plain(title)) || /^(rtx|gtx|rx)\d/.test(want.base) && /\b(\d+\s?tb|nvme|ssd|ips|monitor)\b/.test(plain(title))) && !want.tokens.some(x => WHOLE.test(x))) return { level: 'other', why: ['inside'] };
  if (want.base) {
    const h = hits(t, want), short = want.base.length < 5 || want.number;
    if (h.length) {
      const good = h.filter(x => eq(x.vars, want.vars)), family = want.names.length ? want.names.some(n => t.includes(n)) || t.includes(want.brand) : true;
      const pre = /^[a-z]+/.exec(want.base)?.[0], others = pre && !want.number ? t.some((x, i) => { const c = split(x).base; return c !== want.base && new RegExp(`^${pre}\\d{2,}$`).test(c) || x === pre && /^\d{2,}/.test(t[i + 1] ?? '') && !(pre + t[i + 1]).startsWith(want.base); }) || row(title, want.base) : false;
      if (!good.length) return { level: 'other', why: ['variant', label(want, h[0].vars)] };
      if (good.length < h.length || others) return { level: 'maybe', why: ['several'] };
      if (want.pre.length && !want.pre.every(v => t.some(x => VARIANT.get(x) === v))) { const rival = t.find((x, i) => i && x.length > 1 && VARIANT.has(x) && !want.vars.includes(VARIANT.get(x)) && (want.names.includes(t[i - 1]))); return rival ? { level: 'other', why: ['variant', rival] } : { level: 'maybe', why: ['family'] }; }
      if (short && !family) return { level: 'maybe', why: ['family'] };
      const x = hits(tokens(text), want); if (x.length && !x.some(y => eq(y.vars, want.vars)) && !x.some(y => !y.vars.length)) return { level: 'maybe', why: ['textother', label(want, x[0].vars)] };
      return { level: 'exact', why: null };
    }
    const num = /\d+$/.exec(want.base)?.[0];
    if (!want.number && num?.length >= 3 && (want.brand && t.includes(want.brand) || /^(rtx|gtx|rx)\d/.test(want.base))) {
      const i = t.findIndex(x => split(x).base === num || x === num); if (i >= 0) { const v = uniq([...split(t[i]).vars, ...after(t, i + 1)]); return eq(v, want.vars) ? { level: 'maybe', why: ['number'] } : { level: 'other', why: ['variant', label(want, v)] }; }
    }
    // "Sony 1000XM4" without the letters in front.
    const tail = want.base.replace(/^[a-z]+/, '');
    if (tail.length >= 4 && /[a-z]/.test(tail) && t.includes(want.brand)) { const i = t.findIndex(x => x === tail); if (i >= 0) return i && /^[a-z]{1,3}$/.test(t[i - 1]) && !STOP.has(t[i - 1]) ? { level: 'other', why: ['model'] } : { level: 'maybe', why: ['number'] }; }
    // The title is vague, but the text names it. Another model in the title wins.
    const pre = /^[a-z]+/.exec(want.base)?.[0], named = pre && t.some(x => new RegExp(`^${pre}\\d{2,}`).test(x));
    if (!named && hits(tokens(text), want).some(x => eq(x.vars, want.vars))) return { level: 'maybe', why: ['text'] };
    return { level: 'other', why: ['model'] };
  }
  if (!want.words.length) return { level: 'other', why: ['model'] };
  const glued = t.join(''), found = want.words.filter(w => t.includes(w) || w.length > 4 && glued.includes(w)), last = Math.max(...want.words.map(w => t.lastIndexOf(w)));
  const mine = new Set(want.words), extra = t.filter((x, i) => i > 0 && !mine.has(x) && (VARIANT.has(x) && x.length > 1 || /^gen\d$/.test(x)) && mine.has(t[i - 1]) && !want.tokens.includes(x));
  if (found.length === want.words.length) {
    if (extra.length) return { level: 'other', why: ['variant', extra[0]] };
    if (/^\d{1,2}$/.test(t[last + 1] ?? '') && !isSpec(t, last + 1) && !want.tokens.includes(t[last + 1])) return { level: 'other', why: ['variant', want.words.at(-1) + ' ' + t[last + 1]] };
    return { level: want.words.length > 1 ? 'exact' : 'maybe', why: want.words.length > 1 ? null : ['vague'] };
  }
  return found.length / want.words.length >= .6 && found.length > 1 ? { level: 'maybe', why: ['words'] } : { level: 'other', why: ['model'] };
}
// "iPhone 13/14/15": one ad for a row of models.
const row = (title, base) => { const n = /\d+$/.exec(base)?.[0]; return !!n && new RegExp(`(?:^|\\D)${n}[a-z+]*\\s*[/&]\\s*\\d{${n.length}}(?![\\d.,]|\\s*(?:gb|tb|x|mm|cm|inch|w|hz|mhz)\\b)`).test(plain(title)); };
// Same product, but with more or fewer disks, or another size.
export function differs(want, got) {
  if (want.nas) { if (want.disks == null || got.disks == null) return got.disks > 0 && want.disks == null ? ['disksYes', got.disks] : null; if (want.disks === got.disks) return null; if (!want.disks) return ['disksYes', got.disks]; if (!got.disks) return ['disksNo']; return ['disksOther', got.disks]; }
  if (want.storage && got.storage && want.storage !== got.storage && !(want.storage >= 1000 && Math.abs(want.storage - got.storage) <= 24)) return ['storage', got.storage];
  return null;
}
export const several = title => { const m = /(?:(?:^|\b(?:van|partij|totaal|nog|nieuwe|keurige|mooie)\s|[,(|+:-]\s*)(\d{1,3})\s?x(?=[\s),]|$)|\b(\d{1,3})\s?(?:stuks|st\.?|stk|pcs)\b|\bset van (\d+)|\bpartij\b|\blot of (\d+)|\b(twee|drie|vier|vijf)\b)/.exec(plain(title).replace(/\d+\s*x\s*\d+([.,]\d+)?\s*(tb|gb|mb|ghz|mhz|mm|cm|w\b|"|usb|hdmi|bay|1g|2\.5g|10g)?\S*/g, ' ').replace(/\d+\s?x\s*(usb|hdmi|bay|lan|sata|sd|ddr|m\.?2|nvme|hdd|ssd|thunderbolt|displayport|dp)/g, ' ')); if (!m) return 0; return +(m[1] ?? m[2] ?? m[3] ?? m[4]) || ({ twee: 2, drie: 3, vier: 4, vijf: 5 }[m[5]] ?? 2); };
export const wanted = title => /^\s*(gezocht|gevraagd|gez\b|wanted|suche|gesucht|zoek\b|ik zoek|wtb|te koop gevraagd|inkoop)|\b(gezocht|gevraagd|gesucht)\s*!*\s*$/.test(plain(title));
