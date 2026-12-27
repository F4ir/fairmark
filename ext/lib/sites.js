// Where to search, and how the address of a search page looks.
import { api, FIREFOX } from './shared.js';
const e = encodeURIComponent;
export const SEARCH = {
  marktplaats: t => `https://www.marktplaats.nl/q/${e(t.replace(/\//g, ' ')).replace(/%20/g, '+')}/`,
  '2dehands': t => `https://www.2dehands.be/q/${e(t.replace(/\//g, ' ')).replace(/%20/g, '+')}/`,
  tweakers: t => `https://tweakers.net/aanbod/zoeken/?keyword=${e(t)}`,
  pricewatch: t => `https://tweakers.net/pricewatch/zoeken/?keyword=${e(t)}`,
  ebay: t => `https://www.ebay.nl/sch/i.html?_nkw=${e(t).replace(/%20/g, '+')}`,
  usedproducts: t => `https://usedproducts.nl/zoeken?q=${e(t)}`,
  leapp: t => `https://leapp.nl/search?q=${e(t)}`,
};
// Only links, FairMark does not read these.
export const MORE = [['Back Market', t => `https://www.backmarket.nl/nl-nl/search?q=${e(t)}`], ['Refurbed', t => `https://www.refurbed.nl/search/?query=${e(t)}`], ['Google Shopping', t => `https://www.google.com/search?udm=28&q=${e(t)}`], ['Vinted', t => `https://www.vinted.nl/catalog?search_text=${e(t)}`], ['Facebook Marketplace', t => `https://www.facebook.com/marketplace/search/?query=${e(t)}`], ['Kleinanzeigen', t => `https://www.kleinanzeigen.de/s-${e(t.toLowerCase()).replace(/%20/g, '-')}/k0`]];
export const POLICE = 'https://www.politie.nl/aangifte-of-melding-doen/controleer-handelspartij.html';
// Marktplaats and 2dehands put the results in the page itself: one page per click, without your cookies. The other sites do not want programs to search, so there a normal tab opens that you look at yourself.
export const DIRECT = ['marktplaats', '2dehands', 'usedproducts', 'leapp'], WATCHED = ['marktplaats', '2dehands'];
export const HOSTS = { marktplaats: 'https://www.marktplaats.nl/*', '2dehands': 'https://www.2dehands.be/*', tweakers: 'https://tweakers.net/*', pricewatch: 'https://tweakers.net/*', ebay: 'https://www.ebay.nl/*', usedproducts: 'https://usedproducts.nl/*', leapp: 'https://leapp.nl/*' };
export const EVERY = 'https://*/*';

const GAP = 2500, KEEP = 10 * 60e3, memory = new Map(), last = new Map(), line = new Map();
export const forget = () => memory.clear();
export function direct(site, term, signal) {
  const url = SEARCH[site](term), old = memory.get(url); if (old && Date.now() - old.at < KEEP) return Promise.resolve(old.list);
  const run = async () => {
    const wait = (last.get(site) ?? 0) + GAP - Date.now(); if (wait > 0) await new Promise(r => setTimeout(r, wait)); if (signal?.aborted) throw new Error('stop'); last.set(site, Date.now());
    const r = await fetch(url, { credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(r.status === 429 || r.status === 403 || r.status === 405 ? 'wall' : 'net'); if (new URL(r.url).host !== new URL(url).host) throw new Error('wall');
    const html = await r.text(); if (html.length > 12e6) throw new Error('net'); const home = new URL(url).origin, items = WATCHED.includes(site) ? globalThis.fairmarkRead.mpHtml(html, home)?.items : globalThis.fairmarkRead.cards(site, html, home); if (!items) throw new Error('wall');
    if (memory.size > 40) memory.clear(); memory.set(url, { at: Date.now(), list: items }); return items;
  };
  const p = (line.get(site) ?? Promise.resolve()).then(run); line.set(site, p.catch(() => {})); return p;
}
// All of one ad, on the sites that give their results in one page. One at a time, and never faster than you could click.
const CALM = 1000, texts = new Map(), DAY = 60 * 60e3; let queue = Promise.resolve(), before = 0;
export const READS = 12;
export function whole(x, signal) {
  const old = texts.get(x.url); if (old && Date.now() - old.at < DAY) return Promise.resolve(old.ad); const host = new URL(HOSTS[x.site]).host; if (!WATCHED.includes(x.site) || new URL(x.url).host !== host) return Promise.resolve(null);
  const run = async () => {
    const wait = before + CALM - Date.now(); if (wait > 0) await new Promise(r => setTimeout(r, wait)); if (signal?.aborted) throw new Error('stop'); before = Date.now();
    const r = await fetch(x.url, { credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000) }); if ([403, 405, 429].includes(r.status)) throw new Error('wall'); if (r.status === 404 || r.status === 410) return { gone: true }; if (!r.ok) throw new Error('net'); if (new URL(r.url).host !== host) throw new Error('wall');
    const html = await r.text(), ad = html.length < 6e6 ? globalThis.fairmarkRead.mpFull(html) : null, out = ad?.id === x.id ? ad : null; if (texts.size > 200) texts.clear(); texts.set(x.url, { at: Date.now(), ad: out }); return out;
  };
  const p = queue.then(run); queue = p.catch(() => {}); return p;
}
// What the whole ad says goes on top of what the list said. The short text stays, to recognise the product by.
export const fill = (x, a) => !a ? { ...x, read: 1 } : a.gone ? { ...x, read: 1, gone: true, reserved: true } : { ...x, read: 2, short: x.short ?? x.text, text: a.text || x.text, attrs: [...(x.attrs ?? []), ...a.attrs], price: a.price.kind === 'NONE' && a.price.cents == null && x.price.cents ? x.price : a.price, reserved: x.reserved || a.reserved, stateLabel: a.stateLabel || x.stateLabel, shipping: { pickup: a.shipping.pickup ?? x.shipping?.pickup ?? null, send: a.shipping.send ?? x.shipping?.send ?? null, cost: a.shipping.cost ?? x.shipping?.cost ?? null } };
// Asks the page itself what is on it. Only works on the sites FairMark may read, or right after a click on the button.
export async function readTab(id) {
  try { await api.scripting.executeScript({ target: { tabId: id }, files: ['/content/read.js'] }); const [r] = await api.scripting.executeScript({ target: { tabId: id }, func: () => globalThis.fairmarkRead.page() }); return r?.result ?? { type: 'none' }; } catch { return { type: 'closed' }; }
}
export const allowed = site => api.permissions.contains({ origins: [HOSTS[site]] }).catch(() => false);
export const everywhere = () => api.permissions.contains({ origins: [EVERY] }).catch(() => false);
export const askAll = () => api.permissions.request({ origins: [EVERY] }).catch(() => false);
export const ask = site => api.permissions.request({ origins: [HOSTS[site]] }).catch(() => false);
export { FIREFOX };
