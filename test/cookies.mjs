// Holding back cookies: node test/cookies.mjs. The questions are built like the real ones, and all sites are played by a small server on this computer.
import fs from 'node:fs'; import path from 'node:path'; import { edge, sleep, root } from './edge.mjs'; import * as P from './pages.mjs';
let ok = 0, bad = 0; const is = (n, a, b = true) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log(`WRONG ${n}\n   got ${JSON.stringify(a)}\n   exp ${JSON.stringify(b)}`); } }; setTimeout(() => { console.log('STOPPED: too long'); process.exit(1); }, 90000).unref();
const TRACK = own => `<script src="https://www.googletagmanager.com/gtm.js"></script>${own ? `<script src="https://load.${own}/x.js"></script>` : ''}<script src="https://cdn.eigen.test/app.js"></script>`, TALL = '<p id="own">Tafel</p><div style="height:3000px"></div>';
const page = (more, own) => `<!doctype html><meta charset="utf-8"><title>x</title><body>${TALL}${TRACK(own)}${more}</body>`;
// Marktplaats and 2dehands: a frame over the whole page, and the page itself is locked. The settings behind "Privacyvoorkeuren" come in the same kind of frame.
const box = (id, src) => `<div id="sp_message_container_${id}" class="ask" style="display:block;position:fixed;inset:0;z-index:2147483647"><iframe id="sp_message_iframe_${id}" src="https://consent.marktplaats.nl/${src}" style="width:100%;height:100%"></iframe></div>`;
const SP = `<style>.sp-message-open{height:100vh!important;width:100vw!important}.sp-message-open body{overflow:hidden!important;position:fixed!important;margin-top:0!important}</style>${box(11, 'index.html?message_id=11')}<script>document.documentElement.classList.add('sp-message-open');window.prefs=()=>document.body.insertAdjacentHTML('beforeend',${JSON.stringify(box(22, 'privacy-manager/index.html'))})<\/script>`;
// Leapp: a window inside its own element, which insists on being shown.
const PA = `<pandectes-cmp class="ask" style="position:fixed;top:0;left:0;z-index:2147483647;display:block!important"></pandectes-cmp><script>document.querySelector('pandectes-cmp').attachShadow({mode:'open'}).innerHTML='<dialog open style="position:fixed;inset:0;width:600px;height:300px">Jouw privacy</dialog>'<\/script>`;
const js = v => () => ({ body: v, headers: { 'content-type': 'text/javascript' } });
const web = await P.play([[/googletagmanager|tagmanager\.(marktplaats|2dehands)/, js('window.volgt=(window.volgt||0)+1;document.cookie="_ga=1;path=/"')], [/cdn\.eigen\.test/, js('window.eigen=1')], [/consent\.marktplaats/, '<p>Mogen we cookies gebruiken?</p>'],
  [/www\.marktplaats\.nl/, page(SP, 'tagmanager.marktplaats.nl')], [/2dehands\.be/, page(SP, 'tagmanager.2dehands.be')], [/ebay\.nl/, page('<div id="gdpr-banner" class="ask" style="position:fixed;bottom:0;height:200px;width:100%">Cookies</div>')], [/leapp\.nl/, page(PA)], [/tweakers\.net/, page('<div class="ask" style="height:90px">Cookies op Tweakers</div>')], [/winkel\.test/, page(SP)]]);
const MORE = ['https://www.2dehands.be/*', 'https://leapp.nl/*'], b = await edge({ args: web.args, patch: d => { const f = path.join(d, 'manifest.json'), m = JSON.parse(fs.readFileSync(f)); m.host_permissions.push(...MORE); fs.writeFileSync(f, JSON.stringify(m)); } });
try {
  const o = await b.tab(b.url('ui/options.html#ads')); await o.until(`!!document.getElementById('o-cookies')`, 6000);
  const now = () => o.js(`Promise.all([chrome.declarativeNetRequest.getDynamicRules(),chrome.scripting.getRegisteredContentScripts()]).then(([r,c])=>[r[0]?.condition.requestDomains.includes('googletagmanager.com')??null,c.flatMap(x=>x.css||[]).filter(x=>x.includes('cookies-')).length])`), agrees = async x => { for (let i = 0; i < 60; i++) { if (JSON.stringify(await now()) === JSON.stringify(x)) return true; await sleep(100); } return await now(); };
  const ON = [true, 4], OFF = [false, 0], NONE = [null, 0], hit = id => o.js(`document.getElementById('${id}').click()`), sw = () => o.js(`(()=>{const x=document.getElementById('o-cookies');return [x.getAttribute('aria-checked'),x.disabled]})()`);
  // In sight: is the question what you see in the middle of the page? And does the page scroll, follow you, and work itself?
  const see = async (url, then = '') => { const p = await b.tab(url); await sleep(450); const r = await p.js(`(()=>{${then};const ask=[...document.querySelectorAll('.ask')].some(e=>{const c=getComputedStyle(e);return c.display!=='none'&&c.visibility!=='hidden'});scrollTo(0,700);return [ask,scrollY>600,window.volgt||0,/_ga/.test(document.cookie),!!window.eigen,document.documentElement.scrollWidth<=innerWidth]})()`); if (then) await p.shot(path.join(root, 'out/shots/c-prefs.png')); await p.close(); return r; };
  const M = 'https://www.marktplaats.nl/q/tafel/', B = 'https://www.2dehands.be/q/tafel/', E = 'https://www.ebay.nl/', L = 'https://leapp.nl/', T = 'https://tweakers.net/', CLEAN = [false, true, 0, false, true, true];
  is('on at first', [await agrees(ON), await sw()], [true, ['true', false]]);
  for (const [n, u] of [['Marktplaats', M], ['2dehands', B], ['eBay', E], ['Leapp', L]]) is('no question on ' + n, await see(u), CLEAN);
  is('Tweakers asks itself', await see(T), [true, true, 0, false, true, true]); is('nothing on another shop', (await see('https://www.winkel.test/')).slice(0, 5), [true, false, 1, true, true]);
  is('the settings of the site still open', (await see(M, 'window.prefs()'))[0], true);
  // Off: the site asks again, and the banners stay away
  await hit('o-cookies'); is('turns off', [await agrees(OFF), await sw()], [true, ['false', false]]); is('banners are still blocked', await o.js(`chrome.declarativeNetRequest.getDynamicRules().then(r=>r[0].condition.requestDomains.includes('doubleclick.net'))`));
  for (const [n, u] of [['Marktplaats', M], ['eBay', E], ['Leapp', L]]) is('asks again on ' + n, (await see(u))[0], true); is('and is followed', (await see(M))[2], 2);
  await hit('o-cookies'); is('on again', await agrees(ON)); is('clean again', await see(B), CLEAN);
  // One site off, and all off
  await hit('o-ads-leapp'); is('only Leapp off', [await agrees([true, 3]), (await see(L))[0], (await see(M))[0]], [true, true, false]); await hit('o-ads-leapp'); is('Leapp on', await agrees(ON));
  await hit('o-ads'); is('ad blocker off: this waits', [await agrees(NONE), await sw()], [true, ['true', true]]); is('asks', (await see(L))[0], true); await hit('o-ads'); is('back on', [await agrees(ON), await sw()], [true, ['true', false]]);
  for (let i = 0; i < 7; i++) { await hit('o-cookies'); await sleep(40); } is('quick clicks agree', [await agrees(OFF), (await sw())[0]], [true, 'false']); await hit('o-cookies'); is('and on', await agrees(ON));
  is('junk does not get in', await o.js(`import('/lib/shared.js').then(m=>[m.clean({}).cookies,m.clean({cookies:false}).cookies,m.clean({cookies:'x'}).cookies])`), [true, false, true]);
  for (const [w, h] of [[360, 800], [1100, 800]]) { await o.size(w, h); is('fits ' + w, await o.js('document.documentElement.scrollWidth<=innerWidth')); await o.shot(path.join(root, `out/shots/c-${w}.png`)); }
  is('errors', b.seen, []);
} catch (e) { bad++; console.log('CRASH', e.stack); } finally { await b.stop(); web.stop(); } console.log(`${ok} good, ${bad} wrong`); process.exit(bad ? 1 : 0);
