// How good is it still? Reads what the seller says. 0 broken, 1 faults, 2 used, 3 as good as new, 4 new.
import { plain } from './model.js';
export const BROKEN = 0, FAULTS = 1, USED = 2, LIKENEW = 3, NEW = 4;

// What the sites themselves call it.
const LABELS = [
  [/onderdelen|niet werkend|defect|for parts|not working|ersatzteil|nicht funktion|kapot|broken/, 0],
  [/matig|slecht|redelijk|acceptabel|acceptable|akzeptabel|gebreken|sporen van gebruik zichtbaar/, 1],
  [/zo goed als nieuw|zgan|als nieuw|uitstekend|like new|neuwertig|wie neu|geopend|open box|opened|nieuw \(anders\)|new other|neu: sonstige|certified|zeer goed|very good|excellent|sehr gut|mint/, 3],
  [/gebruikt|tweedehands|used|pre-owned|gebraucht|goed|good|gut|opgeknapt|refurbished|gereviseerd|generaluberholt|occasion/, 2],
  [/nieuw|new|neu|sealed|ongebruikt/, 4],
];
export const fromLabel = s => { const p = plain(s).trim(); if (!p) return null; const x = LABELS.find(l => l[0].test(p)); return x ? x[1] : null; };

const NOT = /\b(jamais|aucun|aucune|sans|pas|niet|geen|nooit|zonder|nergens|no|not|never|without|kein|keine|keinerlei|nicht|ohne|nie|vrij van|free of|0|geen enkele)\s+(?:\w+\s+){0,2}$/;
const PAST = /\b(vervangen|gerepareerd|gemaakt|hersteld|opgelost|verholpen|vernieuwd|replaced|repaired|fixed|ersetzt|repariert|remplace|remplacee|reparee?|etait|was|waren|had|mocht|mochten|indien|(?<!\b(?:verkocht|verkoop|verkopen|aangeboden|hem|haar|deze|die|dus|alleen|enkel|geadverteerd)\s)als|wanneer|bij|if|falls|kan|kunnen|zou)\b/;
const LATER = /\b(vervangen|gerepareerd|hersteld|opgelost|verholpen|vernieuwd|replaced|repaired|fixed|ersetzt|repariert)\b/;
const W = String.raw;
const RULES = [
  [0, W`\b(defect|defecte|defekt|defekte|defective|kapot|kapotte|kaputt|broken|onbruikbaar|total loss|dood|dead on arrival|doa)\b`],
  [0, W`\b(werkt|functioneert|doet(?: het)?|start|gaat|boot|laadt|funktioniert|geht|lauft|works?|turns?|powers?|boots?)\s+(?:hij\s+|het\s+|helaas\s+|leider\s+|does\s+)?(?:helemaal\s+)?(?:niet|nicht|not)\b(?!\s+(?:meer\s+)?(?:gebruikt|zichtbaar|alleen|only|nur))(?!\s+(?:met|op|with|on|mit)\b)`],
  [0, W`\b(?:start|starten|gaat|staat)\s+(?:hij\s+|het\s+|helaas\s+)?niet\s+(?:meer\s+)?(?:op|aan)\b(?!\s+(?:batterij|accu))`],
  [0, W`\b(?:does|will|do)(?:n't| not)\s+(?:work|turn on|power on|boot|start|charge)\b`],
  [0, W`\b(?:voor|als|for|fur|as)\s+(?:de\s+)?(?:onderdelen|spare parts|parts|ersatzteile|sloop|bastler)\b`, 'parts'],
  [0, W`\b(?:niet(?:-|\s)?werkend[e]?|not working|non(?:-|\s)?working|nicht funktionsfahig|ohne funktion)\b`],
  [0, W`\b(?:(?:is|zijn|ging|was|toch)\s+(?:helaas\s+|nu\s+|ineens\s+|opeens\s+|plotseling\s+)?stuk\s+gegaan|(?:is|zijn)\s+(?:helaas\s+|nu\s+|wel\s+)?stuk(?=\s*(?:[.,!;]|$|en\b|dus\b|maar\b)))`],
  [1, W`\bvoor\s+(?:de\s+|een\s+)?(?:knutselaars?|handige\s*(?:harry|klusser|knutselaar|man|jongen)?|hobbyist|doe-het-zelver)\b`],
  [0, W`\ben panne\b|\bhors[\s-]service\b|\bhs\b(?=\s*(?:[,.!)]|$))|\bne\s+(?:fonctionne|marche|demarre|charge)\s+(?:pas|plus)\b|\bne\s+s'allume\s+(?:pas|plus)\b|\bpour\s+(?:les\s+)?pieces\b|\bdefectueu(?:x|se)\b`],
  [1, W`\b(casse|cassee|fissure|fissuree|fele|felee)\b|\bpour\s+bricoleurs?\b`],
  [0, W`\b(waterschade|water damage|wasserschaden|brandschade|icloud(?:\s+|-)?(?:lock(?:ed)?|vergrendeld|slot)|vergrendeld op icloud)\b`],
  [1, W`\b(barst|barsten|barstje|barstjes|gebarsten|scheur|scheurtje|scheuren|cracked|crack|cracks|gesprungen|riss|risse)\b`],
  [1, W`\b(gebreken|mankement|mankementen|storing|storingen|haperingen|hapert|issue|issues|problemen|macken|faulty|mangel|kuren)\b`],
  [1, W`\b(?:(?:scherm|display)\s?schade|schade (?:aan|op|in) (?:het |de |t )?(?:beeld)?(?:scherm|display)|(?:damaged|cracked|broken) (?:screen|display)|(?:screen|display) (?:damage|damaged|cracked)|displayschaden)\b`],
  [1, W`\b(?:dode pixels?|dead pixels?|inbranding|burn(?:-| )in|vlekken in (?:het )?scherm|backlight bleed)\b`],
  [1, W`\b(?:deuk|deuken|flinke krassen|diepe krassen|diepe kras|veel krassen|zware gebruikssporen|duidelijke gebruikssporen|dent|dents|deep scratch(?:es)?|delle|dellen|beule|tiefe kratzer)\b`],
  [1, W`\b(?:(?:accu|batterij|battery|akku)\s+(?:is\s+)?(?:slecht|zwak|versleten|snel leeg|bad|dead|schwach|aan vervanging toe)|opknapper|kluspunt|klusproject)\b`],
  [2, W`\b(?:lichte |kleine |minimale |wat |enkele |normale |some |light |minor |leichte )?(?:gebruikssporen|gebruikerssporen|gebruiksspoor|slijtage|slijtageplekken|krasje|krasjes|kras|krassen|scratch|scratches|signs of (?:use|wear)|gebrauchsspuren|kratzer)\b`, 'marks'],
  [3, W`\b(?:z\.?\s?g\.?\s?a\.?\s?n\.?|zo goed als nieuw|zogoed als nieuw|als nieuw|like new|as new|neuwertig|wie neu|nauwelijks gebruikt|amper gebruikt|bijna niet gebruikt|kaum benutzt|barely used|hardly used|in nieuwstaat|nieuwstaat|(?:een paar|enkele|1|2|3|een|twee|drie) keer gebruikt)`],
  [4, W`\b(?:nieuw in (?:de )?(?:doos|verpakking)|ongeopend|ongeopende|geseald|sealed|unopened|brand new|nooit gebruikt|ongebruikt|never used|unused|unbenutzt|nagelneu|splinternieuw|gloednieuw|fabrieksnieuw|originalverpackt)\b`],
].map(([l, r, k]) => [l, new RegExp(r, 'g'), k]);
const clip = (raw, a, b) => { let x = Math.max(0, a - 28), y = Math.min(raw.length, b + 34); while (x > 0 && /\S/.test(raw[x - 1])) x--; while (y < raw.length && /\S/.test(raw[y])) y++; return (x ? '… ' : '') + raw.slice(x, y).trim() + (y < raw.length ? ' …' : ''); };

// Gives { level, from, quote, sure, notes }. `quote` is the piece of the ad it comes from, so you can judge for yourself.
export function judgeState(ad) {
  const label = fromLabel(ad.stateLabel), raw = `${ad.title ?? ''}. ${ad.text ?? ''}`.replace(/\s+/g, ' ');
  // Accents go, but the length stays the same: that way the quote is cut from the right place.
  const p = Array.from(raw).map(c => plain(c).slice(0, 1) || ' ').join(''), found = [], notes = [];
  for (const [level, re, kind] of RULES) for (const m of p.matchAll(re)) {
    const a = m.index, z = a + m[0].length, before = p.slice(Math.max(0, a - 40), a).split(/[.!?;:\n]|, | maar | but | aber /).pop(), next = p.slice(z, z + 60).split(/[.!?;\n]| maar | but | aber /)[0];
    if (level < 3 && !/niet|nicht|not|n't|no /.test(m[0]) && NOT.test(before + ' ')) { if (level === 2 || level === 1) notes.push({ good: true, quote: clip(raw, a, z) }); continue; }
    if (level >= 3 && NOT.test(before + ' ')) continue;
    if (level >= 3 && /\b(ventilator|accu|batterij|voeding|schijf|schijven|hdd|ssd|scherm|kabel|oplader|hoes\w*|filter|banden|battery|charger|koeler|fan|lader|verpakking|doos|disk|disks|akku)\s*(?:is|zijn|ook|zit|zitten|ist)?\s*(?:\w+\s)?$/.test(before)) continue;
    if (level < 2 && (LATER.test(next) || PAST.test(before))) { notes.push({ fixed: true, quote: clip(raw, a, z) }); continue; }
    // The camera of a phone is not the phone.
    if (level === 0 && /\b\w*(camera|speaker|luidspreker|microfoon|flitser|face id|touch id|vingerafdrukscanner)\s*(?:is|werkt|doet het|zijn|ook)?\s*(?:helaas\s)?$/.test(before) && !/\b\w*(camera|speaker|microfoon|flitser)\b/.test(plain(ad.title ?? ''))) { found.push({ level: 1, quote: clip(raw, a, z) }); continue; }
    // "You get a broken jigsaw for free with it."
    if (level < 2 && /\b(gratis|krijg\w* er|erbij|ook nog|cadeau)\s*(?:nog\s)?(?:een|1|m'n|mijn)?\s*$/.test(before)) continue;
    // A loose extra that is broken does not make the thing itself broken.
    if (level === 0 && /\b(doos|verpakking|doosje|handleiding|box|dekseltje|klepje|knopje|lampje|schijf|hdd|harde schijf|disk|kabel|usb poort|poort|port)\s*(?:is|zijn|helaas|ook|ist)?\s*(?:helaas\s)?$/.test(before)) { found.push({ level: 1, quote: clip(raw, a, z) }); continue; }
    if (level === 0 && /\b(de andere?|tweede|reserve|een van de \w+|1 van de \w+)\s*(?:\w*(?:accu|batterij|akku)\w*\s*)?(?:is|zijn|ist)?\s*(?:helaas\s)?$/.test(before) && /\b\w*(accu|accus|batterij|batterijen|akku|akkus)\b/.test(p.slice(Math.max(0, a - 400), a))) { found.push({ level: 1, quote: clip(raw, a, z) }); continue; }
    found.push({ level, quote: clip(raw, a, z), kind });
  }
  const bad = found.filter(x => x.level < 2).sort((x, y) => x.level - y.level)[0], marks = found.find(x => x.level === 2), good = found.filter(x => x.level > 2).sort((x, y) => x.level - y.level)[0];
  let level, from = 'text', quote = '';
  if (label === 0) { level = 0; from = 'label'; quote = bad?.quote ?? ''; }
  else if (bad) { level = label === 4 && bad.level === 1 ? 1 : bad.level; quote = bad.quote; }
  else if (label != null) { level = label; from = 'label'; if (label === 4 && good?.level === 3) { level = 3; quote = good.quote; from = 'text'; } else if (label > 2 && marks) { level = label === 4 ? 3 : label; quote = marks.quote; } else if (label === 2 && good?.level === 3 && !marks) { level = 3; quote = good.quote; from = 'text'; } }
  else if (marks) { level = good?.level === 3 ? 3 : 2; quote = marks.quote; }
  else if (good) { level = good.level; quote = good.quote; }
  else { level = null; from = 'none'; }
  const battery = /\b(?:accu|batterij|battery|akku|batterijconditie|accuconditie|batterijcapaciteit|battery health|maximale capaciteit)\D{0,24}(\d{2,3})\s?%|\b(\d{2,3})\s?%\s?(?:accu|batterij|battery|akku)/.exec(p), pct = +(battery?.[1] ?? battery?.[2] ?? 0);
  return { level, from, quote, notes: notes.slice(0, 3), sure: from === 'label' && !bad || !!bad && (label == null || label <= bad.level + 1), clash: label != null && bad != null && label >= 3, battery: pct >= 40 && pct <= 100 ? pct : null };
}
