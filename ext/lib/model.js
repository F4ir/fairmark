// Which product is this, and is that other ad about the same one?
import { BRANDS, STOP, COLORS, GENERIC, VARIANT, GLUED, PART, SOFTPART, WITH, FOR, HOMEY, WEAR, CALM, vague } from './words.js';

export const plain = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘`´]/g, "'").replace(/ß/g, 'ss');
const UNIT = /^(pack|gb|tb|mb|gig|terabyte|gigabyte|mhz|ghz|hz|w|watt|v|volt|mah|ah|inch|inches|zoll|"|mm|cm|m|km|kg|gr|gram|l|ml|cl|dl|liter|ltr|fps|mp|megapixel|bit|jaar|jaren|maanden|maand|weken|dagen|years|year|jahre|euro|eur|x|st|stuks|stk|pcs|bay|bays|baai|core|cores|kerne|personen|persoons|delig|rpm|tpm|port|ports|poorts|ports|%)$/;
const SPEC = /^(\d+([.,]\d+)?(gb|tb|mb|gig|mhz|ghz|hz|w|watt|v|volt|mah|ah|inch|zoll|mm|cm|km|kg|gr|gram|l|ml|cl|dl|liter|fps|mp|bit|st|bay|core|rpm|jaar|%|"|e|de|ste|nd|rd|th)|\d+x\d+(x\d+)?|\d{1,3}[xk]|x\d+|\d+[.,]\d+)$/;
const dress0 = p => /\b(poppen|barbie|motor)\w*\b/.test(p);
// What you can have several of: "3 zits", "4 stoelen", "14 karaat".
const COUNTED = /^(zits|zit|zitter|zitters|deurs|lades|laden|karaat|krt|versnellingen|stoelen|krukken|planken|borden|kussens|treden|boeken|puzzels)$/;
const YEAR = /^(19[5-9]\d|20[0-4]\d)$/;

// A lens is its length and its opening: "50mm f/1.8", "24-70mm F2.8" become one word.
const GLASS = /\b(\d{1,3})(?:\s?-\s?(\d{2,3}))?\s?mm\b(?:\s*(?:f\s?\/?\s?|1\s?:\s?)?(\d{1,2}(?:[.,]\d)?)(?:\s?-\s?\d(?:[.,]\d)?)?(?![\d.,]*\s?(?:mm|cm|x|inch|gb|tb|mp|m)\b))?/g, CAM = /\b(canon|nikon|nikkor|sony|sigma|tamron|tokina|fuji\w*|zeiss|leica|panasonic|lumix|olympus|samyang|viltrox|lens|lenzen|objectief|objektiv)\b/;
// "Canon 24-70" and "Sony 50 1.8": everybody leaves the mm out.
const ZOOM = /\b(8|1[0-8]|2[0-8]|35|50|55|70|75|80|100|120|150|200)\s?-\s?(1[6-8]|2[0-8]|35|40|45|50|55|70|75|85|105|1[2-5]0|135|180|2[0147]0|250|300|350|400|450|500|600)\b(?!\s?mm|\s?-|[\d.,]*\d)/g, FIXED = /\b(\d{2,3})\s+(?=(?:f\s?\/?\s?)?(?:1\.[2478]|2\.8|3\.5|5\.6)\b)/g;
const glass = s => CAM.test(s) ? s.replace(ZOOM, (m, a, b) => +b > +a ? `${a}-${b}mm` : m).replace(FIXED, '$1mm ').replace(GLASS, (m, a, b, f) => ` ${a}${b ? 'to' + b : ''}mm${f ? 'f' + f.replace(',', '.').replace(/\.0$/, '') : ''} `) : s;
// 205/55 R16
const TYRE = /^\d{3}z\d{2}r\d{2}$/;
export const isLens = b => /^\d+(to\d+)?mm(f[\d.]+)?$/.test(b ?? '');
// One name for things people write in different ways.
const same = s => glass(s)
  // "7000 series": a whole family, from shavers to vacuum cleaners.
  .replace(/\b\d{3,5}[\s-]series?\b|\bseries?\s\d{3,5}\b/g, ' ').replace(/\b(baby|newborn)[\s-]set\b/g, '$1set').replace(/\b\d+(?:[.,]\d+)?(?:\s?x\s?\d+(?:[.,]\d+)?){1,2}\s?(?:m|cm|meter)\b/g, ' ').replace(/\b\d\s?-?\s?in\s?-?\s?1\b/g, ' ').replace(/\b\d{2}\s?(?:-|tot|t\/m)\s?\d{2}(?=\s?(?:inch|"|cm\b))/g, ' ').replace(/\b(\d{3})\s?\/\s?(\d{2})\s?z?r\s?(\d{2})\b/g, '$1z$2r$3').replace(/(?<!\b(?:iphone|ipad|galaxy|pixel|series|serie|watch|pro|max|s|a)\s?)\b\d+\s*(?:t\/m|tm|tot en met)\s*\d+\b/g, ' ')
  // "4/6/8/10" people and "160/180/200" cm: the sizes you can choose from.
  .replace(/\b\d{1,3}(?:\s?\/\s?\d{1,3}){2,}\b/g, m => m.split('/').every(x => +x % 2 === 0 || +x % 5 === 0) ? ' ' : m).replace(/\bmaxi[\s-]cosi\b/g, 'maxicosi').replace(/\borange(?=\s+c\d)/g, 'orangebike')
  .replace(/\blevi'?s\b/g, 'levis')
  .replace(/\b(g[a-z]{2,3})\s?(10[.,]8|12|14[.,]4|18|36)\s?v?(?:-li)?(?:\s?-\s?(\d{1,3})|\s(\d{2,3})(?!\s?(?:nm|ah|v\b|mm|x|w\b)))(?:\s?c)?\b/g, (m, a, b, c, d) => a + b + 'v' + (c ?? d))
  .replace(/\bplay\s*station\b/g, 'playstation').replace(/\bps\s?-?([1-5])\b/g, 'playstation $1').replace(/\bplaystation([1-5])\b/g, 'playstation $1')
  .replace(/\bplaystation\s*(?:[45]\s*)?vr(?:\s*([12]))?\b/g, (m, n) => 'psvr' + (n ?? (/5/.test(m) ? 2 : 1))).replace(/\bps\s?vr\s*([12])\b/g, 'psvr$1').replace(/\bair\s+pods?\b/g, 'airpods').replace(/\bmac\s+book\b/g, 'macbook').replace(/\bi\s+phone\b/g, 'iphone').replace(/\bmark\s+(i{1,3}|iv|[2-5])\b/g, (_, n) => ' mk' + ({ i: 1, ii: 2, iii: 3, iv: 4 }[n] ?? n))
  .replace(/\b(\d{1,2})(?:nd|rd|th|e|de|st)\s+(?:gen(?:eration|eratie)?|generatie)\b/g, ' gen$1 ').replace(/\bgen(?:eration|eratie|\.)?\s*([1-9]\d?)\b/g, ' gen$1 ')
  .replace(/\b(ipad(?:\s+(?:air|mini))?)\b(?!\s+\d\b)([^+&]*?)\bgen([1-9])\b/g, '$1 $3 $2').replace(/\bquiet\s?comfort\s+(\d+)/g, 'qc$1').replace(/\bde'\s?longhi\b/g, 'delonghi').replace(/\b(raspberry\s?pi)\s+(?:sc\d{3,4}\s+)/g, '$1 ').replace(/\bair\s+fryer\b/g, 'airfryer').replace(/\binsta\s?360\b/g, 'instathreesixty').replace(/\bender[\s-]?(\d)\s?v\s?(\d)\b/g, 'ender$1v$2').replace(/\btab\s+([sa]\d{1,2})\b/g, 'tab$1').replace(/\b(16|32|64|128|256|512)\s?go\b/g, '$1gb').replace(/\b(?:dual|quad|hexa|octa|six|eight|\d{1,2})[\s-]?core\b/g, ' ').replace(/\bkarcher\s+k\s?([2-7])\b/g, 'karcher k$1').replace(/\b(?:wd|western digital)\s+((?:\d+\s?tb\s+)?)(red|blue|black|green|purple|gold)\b/g, 'wd$2 $1').replace(/^(?=.*\bwd(?:red|blue|black|green|purple|gold)\b)(.*)$/s, x => x.replace(/\b(nas|hard|disk|drive|harde|schijf|hdd|internal|interne)\b/g, ' ')).replace(/\bsony xm\s?[2-6]\b(?=.*1000)/, 'sony').replace(/\be[\s-]bikes?\b/g, 'ebike').replace(/^(?=.*\b(?:magnifica|dinamica|eletta|primadonna|rivelia)\b)(.*)$/s, x => x.replace(/\be[cst]am\b(?!\s?\d)|\be[cst]am\s?\d[\w.]*(?:\s?[a-z]{1,2}\b(?=\s*(?:$|[-,|])))?/g, ' ')).replace(/^(?=.*\b(?:ipad|iphone|macbook|airpods|apple watch)\b)(.*)$/s, x => x.replace(/\ba[123]\d{3}\b/g, ' ')).replace(/^(?=.*\bsony\b)(?!.*1000\s?-?xm)(.*)$/s, x => x.replace(/\bxm\s?([2-6])\b/, /oordop|earbud|buds|in-?ear/.test(x) ? 'wf1000xm$1' : 'wh1000xm$1')).replace(/\be[\s-](book|reader|mount|step|scooter)(s?)\b/g, 'e$1$2').replace(/\b(airpods(?:\s+(?:pro|max))?|(?:apple\s+)?pencil)\s+([1-9])\b(?!\s*(?:x|st|stuks))/g, '$1 gen$2').replace(/\bserie\b/g, 'series').replace(/\bapple\s+watch\s+(\d{1,2})\b(?!\s*mm)(?:\s+series\b)?/g, 'apple watch series $1').replace(/\blenovothinkpad\b/g, 'lenovo thinkpad').replace(/\bx1\s+(carbon|yoga|nano|extreme|tablet)\b/g, 'x1$1').replace(/\bjoy[\s-]*cons?\b/g, 'joycon').replace(/\b(nintendo\s+switch)\s+1\b/g, '$1').replace(/\bseries\s+([xs])\b/g, 'series$1').replace(/\bxbox\s+one\s+([xs])\b/g, 'xbox one$1').replace(/\bryzen\s+[3579]\s+(?=\d{4})/g, 'ryzen ')
  .replace(/^(?=.*\b(?:elitedesk|prodesk|eliteone|proone|elitebook|probook|zbook)\b)(.*)$/s, x => x.replace(/\bg\s?(\d{1,2})\b/g, ' gen$1 '))
  .replace(/\bdisk\s*station\b/g, 'diskstation').replace(/\bdisk\s+less\b/g, 'diskless').replace(/(\d)\s+\+(?=\s*$|\s*[,(-]|\s+(?:nas|diskstation|diskless|met|zonder|incl\w*|excl\w*|with|without|mit|ohne|server)\b)/g, '$1+').replace(/(\d)\s+plus\b/g, '$1+');

export function tokens(title) {
  const raw = same(plain(title)).replace(/(\d),(\d)/g, '$1.$2').replace(/€\s*[\d.,]+-?/g, ' ').replace(/&amp;/g, '&');
  return (raw.match(/[a-z0-9][a-z0-9.+"%]*|\+|&/g) ?? []).map(t => t.replace(/\.+$/, '').replace(/^\+(.)/, '$1')).filter(Boolean)
    .flatMap(t => /^[a-z]+\+[a-z]/.test(t) ? t.split('+').flatMap((x, i) => i ? ['+', x] : [x]) : [t]);
}
// "x3" is three times something, but a VanMoof X3 and a ThinkPad X280 are not.
const NAMED = (t, i) => /^x\d+$/.test(t[i]) && (t[i].length > 3 || i > 0 && (BRANDS.has(t[i - 1]) || /^(thinkpad|insta360|insta|bmw|lab|poco|nokia|lumix|zenfone|find)$/.test(t[i - 1]))) || /^1\de$/.test(t[i]) && t[i - 1] === 'iphone' || /^i\d$/.test(t[i]) && t[i - 1] === 'roomba' || t[i] === 'm2' && t.some(x => /^(macbook|ipad|imac|mac)$/.test(x)) || /^r[357]$/.test(t[i]) && (t[i - 1] === 'eos' || t[i - 1] === 'canon');
const isSpec = (t, i) => !NAMED(t, i) && SPEC.test(t[i]) || YEAR.test(t[i]) || UNIT.test(t[i]) && i > 0 && /^\d+([.]\d+)?$/.test(t[i - 1]) || /^\d+([.]\d+)?$/.test(t[i]) && (UNIT.test(t[i + 1] ?? '') || COUNTED.test(t[i + 1] ?? '') || /^(maat|mt)$/.test(t[i - 1] ?? ''));

function suffix(s) {
  const out = []; let r = s; while (r) { const g = GLUED.find(x => r.startsWith(x)); if (!g) { out.push(VARIANT.get(r) ?? '~' + r); break; } g === 'promax' ? out.push('pro', 'max') : out.push(VARIANT.get(g) ?? g); r = r.slice(g.length); }
  return out;
}
// ds214play is ds214 + play, but 1000xm4 stays whole.
const split = c => { if (isLens(c)) return { base: c, vars: [] }; const m = /^([a-z]*\d+)([a-z+]*)$/.exec(c); return m ? { base: m[1], vars: suffix(m[2]) } : { base: c.replace(/\++$/, ''), vars: /\+$/.test(c) ? ['+'] : [] }; };
// The words right after the model: "13 Pro Max", "214 play".
function after(t, i) {
  const v = []; for (; i < t.length; i++) { if (/^gen\d+$/.test(t[i])) v.push(t[i]); else if (t[i] === '+' || t[i] === 'plus' && PART.test(t[i + 1] ?? '')) break; // a plus on its own means "and"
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
    // A memory card next to it is not what is inside.
    if (!nas && /^\s*\+?\s*(\w+\s)?(micro\s?-?\s?sd|sd\b|sd-?kaart|sdxc|geheugenkaart|usb|extern|uitbreiding|expansion)/.test(around)) continue;
    taken.push(gb); total += n * gb; best = Math.max(best, gb);
  }
  return { total, best, ram, any: taken.length > 0 };
}
const NAS = /\b(nas|synology|qnap|diskstation|terramaster|drobo|asustor|rackstation)\b/, NODISK = /\b(zonder|excl(?:usief|\.)?|exclusive|no|geen|without|ohne|w\/o|sans|senza)\s+(?:de\s+|enige\s+|harde\s*|hard\s*)?(?:schij\w*|hdd'?s?|disks?|disk\s?drives?|drives?|festplatten?|hd'?s?|harddisks?|dischi)\b|\bdiskless\b|\b0\s?gb\b|\bleeg\b|\bleergehause\b|\bbehuizing\b|\bbare\b|\bohne\s+hdd/;

// What is inside a computer: the kind of processor and the memory. Only when there is one clear answer.
const PI = /\b(raspberry|orange|banana)\s?pi\b/, COMPUTER = /\b(raspberry pi|orange pi|optiplex|elitedesk|prodesk|thinkcentre|esprimo|veriton|expertcenter|thinkpad|latitude|elitebook|probook|zbook|macbook|imac|mac mini|ideapad|vivobook|zenbook|inspiron|vostro|xps|precision|surface|nuc|aspire|pavilion|chromebook|laptop|notebook|workstation|desktop|computer|mini[\s-]?pc|pc)\b/;
export function insides(text, long) {
  const p = plain(text).replace(/(\d),(\d)/g, '$1.$2'), found = new Set();
  for (const m of p.matchAll(/\bc?i([3579])(?=[\s-]?\d{3,5}|\b)/g)) found.add('i' + m[1]); for (const m of p.matchAll(/\bryzen\s*([3579])\b/g)) found.add('Ryzen ' + m[1]); for (const m of p.matchAll(/\bultra\s*([579])\b(?!\s*(gb|tb))/g)) found.add('Ultra ' + m[1]);
  if (/\bceleron\b/.test(p)) found.add('Celeron'); if (/\bpentium\b|\bg[345]\d{3}t?\b/.test(p)) found.add('Pentium');
  const all = [...p.matchAll(/(?:\b([124])\s?x\s?|\b)(\d+(?:\.\d+)?)\s?(gb|tb)\b/g)].map(m => { const after = p.slice(m.index + m[0].length, m.index + m[0].length + 26), before = p.slice(Math.max(0, m.index - 24), m.index); return { gb: (+(m[1] ?? 1)) * +m[2] * (m[3] === 'tb' ? 1000 : 1), named: /^\s*(intern\s|werk|so-?dimm\s)?\s*(ram|l?p?ddr\d?\w?|geheugen|werkgeheugen|memory|arbeitsspeicher)\b/.test(after) || /\b(ram|ddr\d|werkgeheugen|geheugen|memory)\s*:?\s*$/.test(before) && !/\d\s?gb\s*(ram|ddr\d|werkgeheugen|geheugen|memory)\s*$/.test(before), disk: /^\s*(\w+\s)?(ssd|hdd|nvme|m\.2|emmc|opslag|schijf|storage|(micro)?[\s-]?sd(\b|-|kaart|card)|sd-?kaart|geheugenkaart|usb|sandisk)/.test(after) || /\b(sd|microsd|geheugenkaart|sd-?kaart|usb-?stick)\s*:?\s*,?\s*$/.test(before), up: /\b(tot|max|maximaal|up to|uitbreid\w*)\s*(\w+\s)?$/.test(before) }; }).filter(x => !x.up);
  const said = [...new Set(all.filter(x => x.named && x.gb <= 256).map(x => x.gb))]; let ram = said.length === 1 ? said[0] : null; if (!said.length && !long) { const small = all.filter(x => !x.disk && x.gb >= 2 && x.gb <= 64).map(x => x.gb), big = all.some(x => x.gb >= 100); if (small.length === 1 && (big || small[0] <= 32)) ram = small[0]; }
  return { cpu: found.size === 1 ? [...found][0] : null, ram };
}
const weak = c => /^(celeron|pentium)$/i.test(c), better = (want, got) => weak(want) ? !weak(got) : !weak(got) && want.slice(0, -1) === got.slice(0, -1) && got.slice(-1) > want.slice(-1);

// Disks in a longer text: only when it says that they are there, or that they are not.
export function textDisks(text) {
  const p = plain(text).slice(0, 2500); if (NODISK.test(p.replace(/\b(leeg|behuizing|bare)\b/g, ' '))) return 0;
  const m = /\b(?:incl(?:usief|\.)?|inkl(?:usive|\.)?|met|with|mit|including|plus|bevat|voorzien van|er zitten|zitten)\s+(?:de\s+|er\s+)?((?:\w+\s+){0,3}?(?:\d{1,2}\s*(?:x|\*|stuks)\s*)?\d+(?:[.,]\d+)?\s*(?:tb|tera\w*))/.exec(p); return m ? sizes(m[1], true).total || null : null;
}
// Office computers come in sizes under one name, and those are different machines: the small Micro and the bigger SFF.
const DESK = /\b(optiplex|elitedesk|prodesk|thinkcentre|esprimo|veriton|expertcenter)\b/, HP = /\b(elitedesk|prodesk|eliteone|proone|elitebook|probook|zbook)\b/;
export function form(title) {
  const p = plain(title); if (!DESK.test(p)) return null; const tower = /\b(mini|midi|micro)?[\s-]?tower\b|\b(mt|cmt|twr)\b/, q = p.replace(tower, ' ');
  const m = /\b(micro|mff|tiny|dm|usff)\b/.exec(q); if (m) return { size: 'mini', word: { micro: 'Micro', mff: 'Micro', tiny: 'Tiny' }[m[1]] ?? m[1].toUpperCase() };
  if (/\bsff\b|\bsmall form factor\b/.test(q)) return { size: 'sff', word: 'SFF' }; if (/\bmini\b/.test(q)) return { size: 'mini', word: 'Mini' }; return q !== p ? { size: 'tower', word: 'Tower' } : null;
}
const bare = (v, desk) => desk ? v.filter(x => x !== 'mini') : v;
// How big a television or a screen is: a 65 inch one is not a cheaper 55 inch one.
const TV = /\b(tv|televisie|oled|qled|nanocell|monitor|beeldscherm)\b/, TVB = /\b(lg|samsung|philips|sony|tcl|hisense|panasonic|sharp|toshiba)\b/;
export function inch(title, w) {
  const p = plain(title); if (!(TV.test(p) || /\b(macbook|imac)\b/.test(p) || TVB.test(p) && /^(c|g|b|a|cx|bx|gx|s|q|qn|u|x|w|z)\d{1,3}$/.test(w?.base ?? ''))) return null;
  const m = /\b(\d{2,3})(?:[.,]\d)?\s*-?\s*(?:inch\b|zoll\b|"|''|”)/.exec(p) ?? /\b(?:oled|qe|ue|kd|xr|k|gq|tq)[\s-]?(\d{2})(?=[a-z])/.exec(p); if (m) return +m[1] >= 10 && +m[1] < 120 ? +m[1] : null;
  if (/\b(macbook|imac)\b/.test(p)) return null; const n = tokens(title).find((x, i, t) => /^(32|40|42|43|48|49|50|55|58|60|65|70|75|77|82|83|85|86|98)$/.test(x) && !UNIT.test(t[i + 1] ?? '') && !(w?.base ?? '').endsWith(x)); return n ? +n : null;
}
// Sorts of machines that share one name: a KitchenAid Artisan is a mixer, but also a kettle.
const TYPES = [/\bblender/, /waterkoker|kettle/, /foodprocessor|keukenrobot/, /broodrooster|toaster/, /keukenmachine|standmixer|keukenmixer|\bmixer/, /koffie|espresso/, /stofzuiger/, /wasmachine/, /droger/, /vaatwasser|afwasmachine/, /koelkast/, /vriezer/, /magnetron/, /kookplaat/, /airfryer/, /soundbar/, /printer/, /koptelefoon|headphone/, /oordop|earbud/, /strijk/];
export const types = s => TYPES.flatMap((r, i) => r.test(plain(s)) ? [i] : []);
const DULL = /^(slimme|smart|speakers?|luidsprekers?|stereopaar|\w*barbecue|barbeque|bbq|fietscomputer|console|consoles|armband|horloge|neon|bundel|bundle|pakket|wasmachine|stofzuiger|kinderwagen|combiwagen|body|keukenmachine|standmixer|keukenmixer|mixer|blender|waterkoker|foodprocessor|koffiemachine|espresso|espressomachine|koffiezetapparaat|volautomaat|volautomatische|nas|bluetooth|industry|leading|noise|canceling|cancelling|headphones|earbuds|schoenen|sneakers|weegschaal|kinderwagens|ambiance|hard|disk|drive|harde|schijf|desktop|mechanical|keyboard|toetsenbord)$/;
// "Steam Deck OLED 512GB - splinternieuw + SanDisk": the name comes first, and after a dash or a plus comes the rest. Not for games, films and Lego, where the real name often comes last.
const PLAY = /^\W*(nintendo|switch|playstation|ps\s?\d|psp|xbox|wii|gameboy|game boy|lego|dvd|blu-?ray|boek|cd|lp|vinyl|pc game)\b/;
function head(title, t, enough) {
  const p = plain(title); if (PLAY.test(p)) return t; const cut = [...p.matchAll(/\s[-|~*:\u2013\u2014]+\s|[,|(;!/]|\s\+\s/g)];
  for (const m of cut) { const h = tokens(p.slice(0, m.index)); if (!enough(h) || h.some((x, i) => x !== t[i])) continue; const next = t[h.length] === '+' ? '' : t[h.length] ?? ''; if (VARIANT.has(next) || /^gen\d+$/.test(next)) continue; return t.slice(0, h.length); } return t;
}
// What an ad offers, read from its title (and a bit of its text).
export function read(title, more = {}) {
  title = String(title ?? '').replace(/\b(16|32|64|128|256|512)\s?go\b/gi, '$1GB');
  // Marktplaats cuts long titles off: "volautomatische espr..."
  if (/\S+\s+\S+\s+\S*(\.\.\.|\u2026)\s*$/.test(title ?? '')) title = title.replace(/\s+\S*(\.\.\.|\u2026)\s*$/, '');
  const t = tokens(title), p = plain(title), nas = NAS.test(p) || /\bnas\b/.test(plain(more.category)) && !DESK.test(p);
  const brandAt = t.findIndex(x => BRANDS.has(x)); let brand = brandAt >= 0 ? t[brandAt] : '';
  if (!brand && more.brand && BRANDS.has(plain(more.brand))) brand = plain(more.brand);
  let base = '', vars = [], from = -1, to = -1, number = false, pre = [];
  const home = HOMEY.test(p), word = x => /^[a-z]{1,24}$/.test(x ?? '') && !STOP.has(x) && !COLORS.has(x) && !UNIT.test(x) && !VARIANT.has(x) && !PART.test(x);
  const dress = /\b(levis|levi's|wrangler|jeans|broek|chino|pants|heren|dames|shirt|jas|trui)\b/.test(p), fam = i => /^\dx$/.test(t[i]) && i > 0 && (/^(fenix|quatix|tactix|epix|instinct|forerunner)$/.test(t[i - 1]) || word(t[i - 1]) && VARIANT.has(t[i + 1]) && t[i + 1] !== '+');
  const code = i => isLens(t[i]) || fam(i) || /\d/.test(t[i]) && /[a-z]/.test(t[i]) && !isSpec(t, i) && (NAMED(t, i) || !GENERIC.test(t[i])) && !/^(e27|e14|gu10|gu5\.3|\d+x\d+[gt]b)$/.test(t[i]) && !(dress && /^[wl]\d{2}$/.test(t[i])) && !/^gen\d+$/.test(t[i]) && !/^mk\d$/.test(t[i]);
  // "Samsung 980 Pro voor PS5": what comes after "voor" is not what is for sale, as long as there is a brand in front of it.
  const cut = t.findIndex((x, i) => i > 1 && FOR.test(x) && t.slice(0, i).some(y => BRANDS.has(y)) && !t.slice(0, i).some((y, k) => PART.test(y) && !WITH.test(t[k - 1] ?? ''))), end = cut < 0 ? t.length : cut;
  for (let i = 0; i < end && !base; i++) {
    let c = '', a = i, b = i;
    if (/^i[3579]$/.test(t[i]) && /^\d{4,5}[a-z]*$/.test(t[i + 1] ?? '')) { c = t[i + 1]; b = i + 1; }
    else if (code(i)) { c = t[i]; if (/^\d/.test(c) && !/^\d{5}/.test(c) && !TYRE.test(c) && !isLens(c) && i && (/^[a-z]{1,4}$/.test(t[i - 1]) || /^\d{1,2}[a-z]{1,2}$/.test(c)) && word(t[i - 1]) && !BRANDS.has(t[i - 1])) { c = t[i - 1] + c; a = i - 1; } }
    else if (/^\d{1,5}\+?$/.test(t[i]) && !isSpec(t, i) && !(home && vague([t[i - 1] ?? '']) && (+t[i] <= 12 || +t[i] >= 40 && +t[i] <= 400 && +t[i] % 5 === 0)) && i && (word(t[i - 1]) && (!BRANDS.has(t[i - 1]) || /^(playstation|airpods|oneplus|realme|honor|fairphone|xiaomi)$/.test(t[i - 1])) || i > 1 && t[i - 1].length > 2 && VARIANT.has(t[i - 1]) && (word(t[i - 2]) || t[i - 2] === 'air' && t[i - 1] === 'max'))) { c = t[i - 1] + t[i]; a = i - 1; }
    if (!c || c.length < 2) continue;
    const s = split(c); base = s.base; from = a; to = b; vars = uniq([...s.vars, ...after(t, b + 1)]);
    // "MacBook Air M1": here the word in front belongs to the model too.
    pre = t.slice(0, a).filter((x, k) => k && x.length > 1 && VARIANT.has(x) && word(t[k - 1]) && !BRANDS.has(x) && !/^(oled|evo)$/.test(x) && !/^\d{5}/.test(base)).map(x => VARIANT.get(x));
  }
  // Lego and Playmobil count in set numbers, wherever they are in the title.
  if (brand === 'lego' || brand === 'playmobil') { const i = t.findIndex(x => /^\d{4,6}$/.test(x) && !YEAR.test(x)); if (i >= 0) { base = t[i]; from = to = i; vars = []; pre = []; number = true; } }
  // A bare number after a brand: "Samsung 970 Evo", "Lego 75192".
  if (!base) for (let i = 1; i < t.length; i++) if (/^\d{3,6}\+?$/.test(t[i]) && !isSpec(t, i) && BRANDS.has(t[i - 1])) { const s = split(t[i]); base = s.base; from = to = i; number = true; vars = uniq([...s.vars, ...after(t, i + 1)]); break; }
  const names = uniq(t.filter((x, i) => word(x) && (i < from || from < 0) && !(i >= from && i <= to)).slice(0, 5));
  const stop = t.findIndex((x, i) => i > 1 && (/^(met|incl|inclusief|inkl|with|mit|voor|for|fur|wegens|vanwege|kleur|ophalen|bieden|jaar|maanden|oud|perfect|topstaat|nieuwstaat|zgan|ivm|omgeving|regio|maat)$/.test(x) || x === 'in' && !/^(games|boeken|cd-s)/.test(more.category ?? '')) && t.slice(0, i).filter(y => word(y)).length > (/^(wegens|vanwege|kleur|ophalen|bieden|jaar|maanden|oud|topstaat|ivm|omgeving|regio)$/.test(x) || x === 'in' && t[i + 1] === 'topstaat' ? 0 : 1)), lead0 = stop < 0 ? t : t.slice(0, stop), lead = base || /^(games|boeken|cd-s)/.test((more.category ?? '').split('/').at(-1)) || /^(boeken|cd-s)/.test(more.category ?? '') ? lead0 : head(title, lead0, h => h.filter(x => word(x) && !DULL.test(x)).length > 1), own = /^(airpods|ipad|iphone|macbook|imac|homepod|pencil)$/, dull = lead.filter(x => word(x) && !DULL.test(x)).length > 1;
  const words = base ? [] : [...new Set(lead.filter((x, i) => (word(x) || VARIANT.has(x) && i > 0 && (word(t[i - 1]) || VARIANT.has(t[i - 1])) && x.length > 1 || /^gen\d+$/.test(x)) && !isSpec(t, i) && !(dull && DULL.test(x)) && !(x === 'apple' && lead.some(y => own.test(y)))))].slice(0, 4);
  // "Stokke Tripp Trapp stoel": with a brand and two names nobody needs the word chair, and half of the ads do not have it.
  if (!base && brand && words.length > 3) { const i = words.findIndex(x => HOMEY.test(x) && vague([x])); if (i > 0) words.splice(i, 1); }
  if (!base && brandAt >= lead.length && words.length > 1 || base && brandAt > to && t.slice(to + 1, brandAt).includes('+')) brand = '';
  const f = base ? form(title) : null; let term = say({ t, brand, brandAt, base, vars, names, words, number, from, to, pre }); if (f && !term.includes(f.word)) term = term.replace(/ Mini$/, '') + ' ' + f.word;
  const comp = COMPUTER.test(p) && !nas && !/^(rtx|gtx|rx|ryzen|threadripper)/.test(base), inner = comp ? insides(title) : {}; const z = sizes(title, nas), nodisk = nas && NODISK.test(p);
  const whole = CHIP.test(base) && !number && isPc(title, base); if (whole) term += ' PC'; const size = inch(title, { base }); if (size && size >= 32) term += ` ${size} inch`; if (PI.test(p) && inner.ram && !/\d\s?gb/i.test(term)) term += ` ${inner.ram}GB`;
  // "Arroyo C5": the C5 alone does not say which one, there is a Grenoble C5 as well.
  const fore = base && !number && base.length < 5 && from > 0 && /^[a-z]{4,}$/.test(t[from - 1]) && word(t[from - 1]) && !BRANDS.has(t[from - 1]) && !KIND.test(t[from - 1]) ? t[from - 1] : '';
  return { fore, tyre: TYRE.test(base), vague: !base && (vague(words, brand) || WEAR.test(p) && !dress0(p)), calm: CALM.test(p), pi: PI.test(p), term, brand, base, vars, whole, comp, cpu: inner.cpu ?? null, ram: inner.ram ?? null, inch: size, types: base ? [] : types(title), form: f, desk: DESK.test(p), pre, names, words, number, nas, storage: nas ? null : z.best >= 16 ? z.best : null, disks: nas ? nodisk && !(z.total >= 60) ? 0 : z.total >= 60 ? z.total : null : null, tokens: t };
}

// How people would type it in a search box.
const NICE = { optiplex: 'OptiPlex', elitedesk: 'EliteDesk', prodesk: 'ProDesk', thinkcentre: 'ThinkCentre', elitebook: 'EliteBook', probook: 'ProBook', iphone: 'iPhone', ipad: 'iPad', imac: 'iMac', macbook: 'MacBook', airpods: 'AirPods', playstation: 'PlayStation', gopro: 'GoPro', oneplus: 'OnePlus', thinkpad: 'ThinkPad', orangebike: 'Orange', maxicosi: 'Maxi-Cosi', ikea: 'IKEA', lego: 'Lego', ii: 'II', iii: 'III', iv: 'IV', oled: 'OLED', se: 'SE', xl: 'XL', xt: 'XT', xtx: 'XTX', fe: 'FE', nas: 'NAS', seriesx: 'Series X', seriess: 'Series S', onex: 'One X', ones: 'One S', ti: 'Ti', instathreesixty: 'Insta360', wdred: 'WD Red', wdblue: 'WD Blue', wdblack: 'WD Black', wdgreen: 'WD Green', wdpurple: 'WD Purple', wdgold: 'WD Gold' };
const CAPS = /^(xxl|ef|rf|fe|efs|gsr|gsb|gbh|gws|gst|gop|gks|ucs|hp|lg|aeg|jbl|jvc|kef|tcl|dji|aoc|msi|ibm|htc|sram|smeg|qnap|eos|rtx|gtx|rx|qc|wh|wf|ssd|gpu|cpu)$/;
const nice = w => NICE[w] ?? (/^gen\d+$/.test(w) ? w.slice(3) : CAPS.test(w) || /\d/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1));
function say({ t, brand, brandAt, base, vars, names, words, number, from, to, pre }) {
  if (!base) return [...(brand && !words.includes(brand) ? [brand] : []), ...words].map(w => /^gen/.test(w) && !/airpods|pencil/.test(words.join()) ? 'Gen ' + w.slice(3) : nice(w)).join(' ');
  const out = [], kind = /^(nas|diskstation|server|serveur|netwerkschijf|laptop|telefoon|smartphone|computer|pc|draadloze|koptelefoon|camera|videokaart|gpu|nieuwste|console|spelcomputer|core|oled|qled|evo|tv|televisie|smart)$/;
  // The maker of a video card hardly matters for the price of the chip.
  if (brand && !(from <= brandAt && brandAt <= to) && !/^(rtx|gtx|rx)\d/.test(base)) out.push(brand);
  if (TYRE.test(base)) out.push(...t.filter(x => /banden$/.test(x)).slice(0, 1)); else if (!number && (base.length < 6 || /^series\d/.test(base) || isLens(base))) { const n = t.slice(0, from).filter(x => names.includes(x) && x !== brand && !kind.test(x)).slice(-1); out.push(...n); }
  out.push(...t.slice(0, from).filter(x => pre.includes(VARIANT.get(x)) && x.length > 1));
  const core = t.slice(from, to + 1), glue = core.length === 2 && /^(ds|rs|ts|tvs|wh|wf|rt|xm|qc|hd|sm|gt)$/.test(core[0]) ? [core.join('')] : core; out.push(...glue);
  let s = [...new Set(out)].map(nice).join(' ').replace(/^(.*\d)([A-Z]{3,})$/, (m, x, y) => GLUED.includes(y.toLowerCase()) ? x + y.toLowerCase() : m).replace(/^((?:RTX|GTX|RX) ?\d+)(TI|XTX?)$/, (m, x, y) => x + ' ' + nice(y.toLowerCase())).replace(/(\d)([A-Z]+)$/, (m, x, y) => /^(A|SE)$/.test(y) ? x + y.toLowerCase() : m);
  s = s.replace(/\bX1(CARBON|YOGA|NANO|EXTREME|TABLET)\b/, (m, x) => 'X1 ' + x[0] + x.slice(1).toLowerCase()).replace(/(\d+)(?:TO(\d+))?MM(?:F([\d.]+))?/i, (m, x, y, z) => x + (y ? '-' + y : '') + 'mm' + (z ? ' ' + z : '')).replace(/\bTAB([SA]\d+)/, 'Tab $1').replace(/\b(\d{3})Z(\d{2})R(\d{2})\b/, '$1/$2 R$3').replace(/\bPSVR1\b/, 'PlayStation VR').replace(/\bENDER(\d)V(\d)/i, 'Ender $1 V$2').replace(/\b(G[A-Z]{2,3})([\d.]+)V(\d+)\b/, '$1 $2V-$3');
  const has = split(core.join('').replace(/^i[3579](?=\d{4})/, '')).vars;
  for (const v of after(t, to + 1)) if (!has.includes(v)) s += v === '+' ? /\d$/.test(s) ? '+' : ' Plus' : /^i{2,3}$|^iv$/.test(v) && t.some(x => /^mk\d$/.test(x)) ? ' Mark ' + nice(v) : ' ' + (/^gen/.test(v) ? HP.test(t.join(' ')) ? 'G' : /ipad|airpods|pencil/.test(t.join(' ')) ? '' : 'Gen ' : '') + nice(v);
  return s;
}

// "voor iPhone 13" says it is an accessory, "voor de kerst" does not.
const known = (l, want) => { const x = l.find(y => !STOP.has(y) && !COLORS.has(y)); return !x || BRANDS.has(x) || /\d/.test(x) || (want?.tokens ?? []).includes(x) || VARIANT.has(x) || /^(o\.?a|diverse|verschillende|garmin|galaxy|serie|series|type)$/.test(x); };
// Not the product, but something that belongs with it.
// "PlayStation 4 / PS4 controller", "some PlayStation 4 games": it starts with the name of the console, but that is not what you get.
const LONE = /^\W*(?:(?:een aantal|diverse|losse|originele|verschillende|\d+x?) )*(?:sony |microsoft |nintendo )?(?:(?:playstation|ps|xbox|switch)\s?(?:\d|one|series [xs])?[\s\/]*){1,2}(?:draadloze )?(?:controllers?|spel|spelen|spellen|games?)\b(?!\s*(?:console|pakket))/;
export function part(title, want, info = {}) {
  if (want?.base && LONE.test(plain(title)) && !LONE.test((want.tokens ?? []).join(' '))) { info.fixed = true; return 'part'; }
  const t = tokens(title), mine = new Set(want?.tokens ?? []), at = where(t, want); let linked = false;
  const p = plain(title);
  if (/\b(lege doos|alleen de? ?doos|alleen de verpakking|empty box|box only|only box|nur ovp|leere? (ovp|box|karton)|doos zonder)\b/.test(p) || /(?<!(?:\b(?:geen|zonder|no|without|ohne|in|met|incl|inclusief|en|originele|orginele|with|de|mit|geseald|gesealde|dichte|nieuwe|ongeopende)|[+&|,/])\s?)\b(?:doos|doosje|verpakking|box)\s*$/.test(p) && at.length && t.length < at.at(-1) + 6 && !mine.has('box')) return 'box';
  for (let i = 0; i < t.length; i++) {
    if (WITH.test(t[i])) { linked = true; continue; }
    if (FOR.test(t[i]) && i > 0 && at.some(a => a > i && a - i < 9) && known(t.slice(i + 1, at.find(a => a > i) + 1), want)) { if (at.every(a => a > i) && t.slice(0, i).some(x => !STOP.has(x) && !mine.has(x) && !COLORS.has(x) && /[a-z]{2}/.test(x)) || !t.slice(0, i).some(x => mine.has(x) && !STOP.has(x) && !BRANDS.has(x))) { info.fixed = true; info.name = t.slice(0, i).findLast(x => /^[a-z]{3,}$/.test(x) && !STOP.has(x)) ?? ''; return 'part'; } }
    if (!PART.test(t[i]) || mine.has(t[i])) continue;
    // "Veel accessoires en games" comes with it.
    if (i && at.some(a => a < i) && /^(veel|vele|diverse|div|alle|originele|orginele|twee|drie|vier|extra)$/.test(t[i - 1])) { linked = true; continue; }
    if (want?.nas && /^(behuizing|case)$/.test(t[i])) continue;
    if (/^standaard$/.test(t[i]) && /^(edition|editie|uitvoering|versie|model|maat)$/.test(t[i + 1] ?? '') || /^e?mount$/.test(t[i]) && isLens(want?.base)) continue;
    if (linked) continue;
    // "Sony WH-1000XM4 draadloze headset" is the thing itself.
    if (/^(headset|headphones?|koptelefoon)$/.test(t[i]) && /^(wh|wf|qc|hd|mdr|arctis|momentum|px)\d/.test(want?.base ?? '')) continue;
    if (t[i] === 'headset' && /\b(quest|pico|vive|psvr|vr|valve index)\b/.test(p)) continue;
    // "Accu boormachine" and "game PC" are the thing itself.
    if (/^(accu|akku)$/.test(t[i]) && /(machine|boor|schroef|bohrer|schrauber|zaag|schuur|slijp|maaier|blazer|trimmer|schaar|stofzuiger|grinder|drill)/.test(t.filter((x, k) => k !== i).join(' ')) && !t.slice(i + 1, i + 2).some(x => FOR.test(x))) continue;
    if (/^games?$/.test(t[i]) && /^(pc|pcs|computer|laptop|console|edition|boy)$/.test(t[i + 1] ?? '')) continue;
    const first = at.length ? at[0] : -1;
    if (SOFTPART.test(t[i]) && first >= 0 && i > first + 4) continue;
    if (t.slice(i + 1, i + 4).some(x => /^(vervangen|vernieuwd|replaced)$/.test(x)) || /^(kapot|gebarsten|barst|barstje|stuk|defect|vervangen|kras|krassen|broken|cracked|replaced|\d+(?:%|hz)|goed|nieuw)$/.test(t[i + 1] ?? '') || /(accu|akku|batterij|battery|scherm|display)$/.test(t[i]) && /^\d+$/.test(t[i + 1] ?? '') || i && /^(nieuwe|goede|new|neuer|neue|\d{2,3}%)$/.test(t[i - 1]) && first >= 0 && first < i) continue;
    if (SOFTPART.test(t[i]) && /^\d/.test(t[i - 1] ?? '') && !(at.some(a => i - 1 >= a && i - 1 <= a + 1) && want?.base.endsWith(t[i - 1]))) continue;
    if (!(first > i && t.slice(i + 1, first).some(x => FOR.test(x)))) info.word = t[i]; info.name = t[i]; return 'part';
  }
  // A keyboard is a product of its own, but next to the name of a laptop it is a part.
  if (/\b\w*(toetsenbord|keyboard|tastatur|trackpad|touchpad)\b/.test(p) && /\b(thinkpad|latitude|elitebook|probook|zbook|macbook|ideapad|vivobook|zenbook|laptop)\b/.test((want?.tokens ?? []).join(' ')) && ![...mine].some(x => /toetsenbord|keyboard/.test(x)) && !linked && !/\b(i[3579]|ryzen|laptop|m[1-5]|\d+\s?gb)\b/.test(p)) return 'part';
  if (/\b(alleen|enkel|only|nur|losse?)\s+(het |de |the )?(moederbord|scherm|behuizing|case|voeding|gehause|front)/.test(p) && !want?.nas) return 'part';
  return '';
}
// The product itself is a part: "hoesje iPhone 13". Then it should be compared with other cases, not with phones.
export function ownPart(title, w) { const i = {}; return (w.base || w.words.length) && part(title, { ...w, tokens: w.tokens.filter(x => !PART.test(x)) }, i) === 'part' ? i.name || '' : ''; }
const STEM = [/hoes|case|cover|sleeve|bumper/, /lader|charger|ladegerat/, /voeding|netzteil|psu|adapter/, /kabel|cable|snoer/, /beugel|houder|holder|bracket|mount|halterung/, /accu|akku|batter/, /band|strap/, /scherm|display|lcd/, /standaard|dock/];
export const sameKind = (word, title) => { const s = STEM.find(x => x.test(word)); return tokens(title).some(x => x === word || (s ? s.test(x) && PART.test(x) : word.length > 4 && x.includes(word))); };
// Words in front of the model that say nothing FairMark knows: "Dell Secure Kabelafdekking OptiPlex 3040". Only matters when the price is far too low as well.
const KIND = /^(laptop|desktop|computer|telefoon|smartphone|mobiel|tablet|camera|console|spelcomputer|server|mini|gaming|game|videokaart|grafische|kaart|koptelefoon|stofzuiger|smartwatch|horloge|fiets|zakelijk|zakelijke|snelle|snel|krachtige|garantie|geforce|radeon|nvidia|core|star|wars|diskstation|galaxy|serie|series)$/;
export const strange = (title, want) => { const t = tokens(title), at = where(t, want)[0] ?? 0, mine = new Set(want.tokens); return t.slice(0, at).some(x => /^[a-z]{4,}$/.test(x) && !mine.has(x) && !STOP.has(x) && !BRANDS.has(x) && !COLORS.has(x) && !VARIANT.has(x) && !KIND.test(x)); };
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
const where = (t, want) => { if (want?.base) return hits(t, want).map(h => h.at); const w = want?.words ?? []; let i = t.findIndex(x => w.includes(x) && !BRANDS.has(x)); if (i < 0) i = t.findIndex(x => w.includes(x)); return i < 0 ? [] : [i]; };
const label = (want, vars) => ((/^[a-z]{1,3}\d/.test(want.base) ? want.base.toUpperCase() : want.base) + vars.map(v => v === '+' ? '+' : v.startsWith('~') ? v.slice(1) : ' ' + v).join('')).replace('max pro', 'pro max').replace(/^([a-z]{4,})(\d)/, '$1 $2');

// "PlayStation 5 + Samsung 980 Pro": the product is only one thing in a bigger lot.
const carried = (t, at, want) => { const w = t.slice(0, at), i = w.findLastIndex(x => WITH.test(x) && !/^(zonder|without|ohne|geen|no|x|w|extra)$/.test(x)); return i > 0 && w.slice(0, i).filter(x => /^[a-z][a-z\d]{2,}$/.test(x) && !STOP.has(x) && !COLORS.has(x) && !want.tokens.includes(x) && !KIND.test(x)).length >= 1; };
const look = w => /^(rond|ovaal|vierkant|eiken|teak|noten|grenen|steiger|mango|glas|marmer|massief)/.exec(w.replace(/^ovale$/, 'ovaal').replace(/^massieve$/, 'massief').replace(/^glazen$/, 'glas'))?.[1] ?? (/^(leer|leren|leder|lederen)$/.test(w) ? 'leer' : /^(velvet|velours)$/.test(w) ? 'velvet' : /^(stof|stoffen)$/.test(w) ? 'stof' : '');
// "stoelen" and "stoel", "jassen" and "jas".
const single = w => /[^aeiou]s$/.test(w) && !/(ss|is|us)$/.test(w) ? single(w.slice(0, -1)) : /([bdfgklmnprst])\1en$/.test(w) ? w.slice(0, -3) : /en$/.test(w) && w.length > 5 ? w.slice(0, -2).replace(/z$/, 's').replace(/v$/, 'f') : w;
// exact, maybe or other. With the reason, so the user can check it.
// A video card or processor that sits in a whole computer is another thing.
const CHIP = /^(rtx|gtx|rx|ryzen|threadripper|\d{4,5}(x3d|[a-z]{0,2})$)/, WHOLE = /\b(\w*pc'?s?|\w*laptop|desktop|computer|notebook|workstation|macbook|systeem|gamesysteem|gamebak|rig|omen|legion|barebone|setup)\b/;
const GLASSMAKER = /\b(7artisans|ttartisans?|voigtlander|pergear|sirui|sigma|tamron|samyang|rokinon|viltrox|meike|yongnuo|tokina|zeiss|laowa|brightin|neewer|kamlan)\b/;
// "RTX 3080, i9 11900K, 32GB RAM" does not say computer, but it is one.
const isPc = (title, base) => { const p = plain(title).replace(/\bdesktop\s+(processor|cpu)\b/g, '$1'); return WHOLE.test(p) || (/^(rtx|gtx|rx)\d/.test(base) ? /\b(\d+\s?tb|nvme|ssd|ips|monitor|i[3579][\s-]?\d{4,5}[a-z]*|(16|32|64|128)\s?gb\s?(ram|ddr[345])|win(dows)?\s?1[01])\b/.test(p) : /\b(rtx|gtx|rx)\s?\d{3,4}/.test(p)); };
export const COPY = /\b(replica|namaak|nep|fake|kloon|clone|lepin|imitatie|dupe|nachbau|1:1)\b/;
export function match(want, title, text = '') {
  const t = tokens(title);
  const pc = want.base && !want.number && CHIP.test(want.base) && isPc(title, want.base); if (pc && !want.whole) return { level: 'other', why: ['inside'] };
  // A whole computer next to whole computers, not next to loose video cards.
  if (want.whole && !pc) return { level: 'other', why: ['model'] };
  // "7artisans 50mm 1.8 (Sony)" fits on a Sony, but Sony did not make it.
  if (isLens(want.base) && want.brand && !GLASSMAKER.test(want.brand) && GLASSMAKER.test(plain(title))) return { level: 'other', why: ['model'] };
  if (want.base) {
    const mine = bare(want.vars, want.desk), h = hits(t, want).map(x => ({ ...x, vars: bare(x.vars, want.desk) })), short = want.base.length < 5 || want.number;
    if (h.length) {
      const good = h.filter(x => eq(x.vars, mine) || isLens(want.base) && !(mine.length && x.vars.length)), family = want.names.length ? want.names.some(n => t.includes(n)) || t.includes(want.brand) : true;
      const pre = /^[a-z]+/.exec(want.base)?.[0], others = pre && !want.number ? t.some((x, i) => { const c = split(x).base; return c !== want.base && new RegExp(`^${pre}\\d{2,}$`).test(c) || x === pre && (/^\d{2,}/.test(t[i + 1] ?? '') || pre.length > 3 && /^\d$/.test(t[i + 1] ?? '')) && !(pre + t[i + 1]).startsWith(want.base); }) || row(title, want.base) : false;
      // "EliteDesk 800" without saying which generation.
      const age = v => v.filter(x => !/^gen/.test(x)); if (!good.length && age(mine).length < mine.length && h.some(x => eq(x.vars, age(mine)))) return { level: 'maybe', why: ['family'] };
      if (!good.length) return { level: 'other', why: ['variant', label(want, h[0].vars)] };
      if (good.length < h.length || others) return { level: 'maybe', why: ['several'] };
      const size = want.form && form(title); if (size && size.size !== want.form.size) return { level: 'other', why: ['variant', label(want, mine) + ' ' + size.word] };
      if (want.pre.length && !want.pre.every(v => t.some(x => VARIANT.get(x) === v))) { const rival = t.find((x, i) => i && x.length > 1 && VARIANT.has(x) && !want.vars.includes(VARIANT.get(x)) && (want.names.includes(t[i - 1]))); return rival ? { level: 'other', why: ['variant', rival] } : { level: 'maybe', why: ['family'] }; }
      if (want.fore && !t.includes(want.fore)) { const x = t[h[0].at - 1] ?? ''; if (/^[a-z]{4,}$/.test(x) && !STOP.has(x) && !COLORS.has(x) && !BRANDS.has(x) && !VARIANT.has(x) && !PART.test(x) && !KIND.test(x) && !HOMEY.test(x) && !/fiets$|^(elite|premium|comfort|sport|dames|heren|urban|limited|special)$/.test(x)) return { level: 'other', why: ['variant', x] }; }
      if (short && !family) return { level: 'maybe', why: ['family'] };
      const x = hits(tokens(text), want).map(y => ({ ...y, vars: bare(y.vars, want.desk) })); if (x.length && !x.some(y => eq(y.vars, mine)) && !x.some(y => !y.vars.length)) return { level: 'maybe', why: ['textother', label(want, x[0].vars)] };
      if (carried(t, h[0].at, want)) return { level: 'maybe', why: ['bundle'] };
      return { level: 'exact', why: null };
    }
    // A lens without its opening in the title.
    if (isLens(want.base)) { const l = t.find(isLens); if (l && !/mmf/.test(want.base) && l.replace(/f[\d.]+$/, '') === want.base) return { level: 'exact', why: null }; return l && want.base.startsWith(l.replace(/f[\d.]+$/, '')) && (!/f/.test(l) || !/mmf/.test(want.base)) ? { level: 'maybe', why: ['family'] } : { level: 'other', why: ['model'] }; }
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
  // "rond" and "ronde", "eiken" and "eikenhouten" say the same.
  for (let i = 0; i < t.length; i++) if (!want.words.includes(t[i])) { const k = look(t[i]), w = k && want.words.find(x => look(x) === k && !t.includes(x)); if (w) t[i] = w; }
  let number = false; for (let i = 0; i < t.length; i++) if (t[i].length > 4 && !want.words.includes(t[i])) { const w = want.words.find(x => x.length > 4 && !t.includes(x) && single(x) === single(t[i])); if (w) { t[i] = w; number = true; } }
  if (want.types?.length) { const k = types(title); if (k.length && !k.some(x => want.types.includes(x))) return { level: 'other', why: ['model'] }; }
  const glued = t.join(''), found = want.words.filter(w => t.includes(w) || w.length > 2 && t.some(x => x.startsWith(w) && /^\d/.test(x.slice(w.length))) || w.length > 4 && glued.includes(w)), last = Math.max(...want.words.map(w => t.lastIndexOf(w)));
  const mine = new Set(want.words), extra = t.filter((x, i) => i > 0 && !mine.has(x) && (VARIANT.has(x) && x.length > 1 || /^gen\d+$/.test(x)) && mine.has(t[i - 1]) && !want.tokens.includes(x));
  if (found.length === want.words.length) {
    if (extra.length && extra.every(x => /^gen/.test(x))) return { level: 'maybe', why: ['family'] };
    if (extra.length) return { level: 'other', why: ['variant', extra[0]] };
    if (/^(\d|1\d)$/.test(t[last + 1] ?? '') && !isSpec(t, last + 1) && !want.tokens.includes(t[last + 1]) && !(t[last - 1] === 'ipad' && want.tokens.includes('keyboard'))) return { level: 'other', why: ['variant', want.words.at(-1) + ' ' + t[last + 1]] };
    const end = want.words.at(-1), next = !want.base && want.words.length > 1 && !t.includes(end) && t.map(x => x.startsWith(end) && x.slice(end.length)).find(x => /^\d$/.test(x || '')); if (next && !want.tokens.includes(end + next)) return { level: 'other', why: ['variant', `${end} ${next}`] };
    if (want.words.length > 1 && carried(t, where(t, want)[0] ?? 0, want)) return { level: 'maybe', why: ['bundle'] };
    const clear = (want.words.length > 1 || want.vague || /^wd[a-z]+$/.test(want.words[0] ?? '')) && !number; return { level: clear ? 'exact' : 'maybe', why: clear ? null : [number ? 'words' : 'vague'] };
  }
  // "Switch OLED": everybody knows who makes it.
  if (found.length > 1 && found.length === want.words.length - 1 && !extra.length && /^(nintendo|apple|valve|microsoft)$/.test(want.words.find(w => !found.includes(w))) && !t.some(x => BRANDS.has(x)) && !(/^(\d|1\d)$/.test(t[last + 1] ?? '') && !isSpec(t, last + 1) && !want.tokens.includes(t[last + 1]))) return carried(t, where(t, want)[0] ?? 0, want) ? { level: 'maybe', why: ['bundle'] } : { level: 'exact', why: null };
  return found.length / want.words.length >= .6 && found.length > 1 ? { level: 'maybe', why: ['words'] } : { level: 'other', why: ['model'] };
}
// "iPhone 13/14/15": one ad for a row of models.
const row = (title, base) => { const n = /\d+$/.exec(base)?.[0]; return !!n && new RegExp(`(?:^|\\D)${n}[a-z+]*\\s*[/&]\\s*\\d{${n.length}}(?![\\d.,]|\\s*(?:gb|tb|x|mm|cm|inch|w|hz|mhz)\\b)`).test(plain(title)); };
// Same product, but with more or fewer disks, or another size.
export function differs(want, got) {
  if (want.inch && got.inch && want.inch !== got.inch) return ['inch', got.inch];
  if (want.nas) { if (want.disks == null || got.disks == null) return got.disks > 0 && want.disks == null ? ['disksYes', got.disks] : null; if (want.disks === got.disks) return null; if (!want.disks) return ['disksYes', got.disks]; if (!got.disks) return ['disksNo']; return ['disksOther', got.disks]; }
  // A slower processor or less memory is another computer. A faster one is fine to show, but it does not count for the price.
  const c = want.cpu && got.cpu && want.cpu !== got.cpu, r = want.ram && got.ram && want.ram !== got.ram; if (c && !better(want.cpu, got.cpu)) return ['cpu', got.cpu]; if (r && got.ram < want.ram) return ['ram', got.ram];
  // 240, 250 and 256 GB are the same class, and in an office computer the disk hardly matters: you can swap it.
  if (want.storage && got.storage && !want.desk && Math.abs(want.storage - got.storage) > Math.max(want.storage, got.storage) * .07) return ['storage', got.storage];
  return c ? ['cpu', got.cpu, 'more'] : r ? ['ram', got.ram, 'more'] : null;
}
const COUNT = /^\W*(\d{1,2})\s+(?:[a-z]+\s+){0,3}?\w*(?:stoelen|krukken|fauteuils|lampen|borden|glazen|mokken|kopjes|kussens|banden|velgen|planken|tafels|kasten|boeken|puzzels|jassen|broeken|shirts)\b/;
export const several = title => { const c = COUNT.exec(plain(title)); if (c && +c[1] > 1) return +c[1]; const m = /(?:\b(\d)x\s*(?:[-|)]|$)|\b(?:stereo\s?paar)\b|(?:^|\b(?:van|partij|totaal|nog|nieuwe|keurige|mooie)\s|[,(|:-]\s*)(\d{1,3})\s?x(?=[\s),]|$)|\b(\d{1,3})\s?(?:stuks|st\.?|stk|pcs)\b|\bset van (\d+)|\bpartij\b|\blot of (\d+)|\b(twee|drie|vier|vijf)\b)/.exec(plain(title).replace(/\d+\s*x\s*\d+([.,]\d+)?\s*(tb|gb|mb|ghz|mhz|mm|cm|w\b|"|usb|hdmi|bay|1g|2\.5g|10g)?\S*/g, ' ').replace(/\d+\s?x\s*(usb|hdmi|bay|lan|sata|sd|ddr|m\.?2|nvme|hdd|ssd|thunderbolt|displayport|dp)/g, ' ')); if (!m) return 0; return +(m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5]) || ({ twee: 2, drie: 3, vier: 4, vijf: 5 }[m[6]] ?? 2); };
// "Ik zoek er een" in the text, but not "zoekt een nieuwe eigenaar".
export const asks = text => /^\s*(?:(?:hallo|hoi|beste|goedendag)\b[^.!?]{0,20}?)?[,!.\s]*(?:gezocht\b|(?:ik\s+(?:ben\s+)?|wij\s+|we\s+)?(?:op\s+)?zoek(?:en)?\s+(?:naar\s+)?(?:er\s+een|een|iemand)\b(?!\s+(?:nieuwe?|goede?|ander|leuke?|lieve?|fijne?)\s+(?:eigenaar|baasje|huis|huisje|thuis|koper|plek\w*|bestemming|adres)))|^\s*(?:bonjour[,!\s]*)?(?:je\s+)?(?:re)?cherche\b|\bqui\s+en\s+a\s+un\b|\bwie heeft er\b[^.!?]{0,40}\bte koop\b/.test(plain(text));
export const wanted = title => /^\s*(je cherche|cherche|recherche|gezocht|gevraagd|gez\b|verkoop (?:jouw|je|uw)\b|wanted|suche|gesucht|zoek\b|ik zoek|wtb|te koop gevraagd|inkoop|te huur|huur\b|verhuur)|\bhuren\b|\b(gezocht|gevraagd|gesucht|te huur)\s*(!|$|[|:\/-])|\bwij kopen\b|\b(wilt u|wil je)\b.*\bverkopen\b|\bverkopen\s*\?/.test(plain(title));
