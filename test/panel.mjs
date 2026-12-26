// The whole way in a real browser, on made up sites: node test/panel.mjs. Six parts, each in its own browser, never more than four at the same time.
import { edge, sleep, root } from './edge.mjs'; import * as P from './pages.mjs'; import path from 'node:path';
import { spawn } from 'node:child_process';
const part = process.argv[2]; if (!part) { const queue = []; let free = 4; const turn = () => new Promise(y => free ? (free--, y()) : queue.push(y)), done = () => queue.length ? queue.shift()() : free++; const all = await Promise.all(['ads', 'tabs', 'kinds', 'saved', 'watch', 'storm'].map(async n => { await turn(); return new Promise(y => { const c = spawn(process.execPath, [import.meta.filename, n]); let o = ''; c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('exit', x => { console.log(`== ${n}\n${o.trim()}`); done(); y(x); }); }); })); process.exit(all.some(Boolean) ? 1 : 0); }
let ok = 0, bad = 0; const is = (n, a, b = true) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log(`WRONG ${n}\n   got ${JSON.stringify(a)}\n   exp ${JSON.stringify(b)}`); } }; const has = (n, s, re) => is(`${n} ${re}`, re.test(s ?? '') || (s ?? '').slice(0, 260), true);
setTimeout(() => { console.log('STOPPED: too long'); process.exit(1); }, 60000).unref();
const rows = [P.mpRow(11, 'Synology DS214', 50), P.mpRow(12, 'Synology DS214 NAS', 60), P.mpRow(13, 'Synology DiskStation DS214', 55), P.mpRow(14, 'Synology DS214+', 90), P.mpRow(15, 'Synology DS214play', 80), P.mpRow(16, 'Synology DS214 defect', 15), P.mpRow(17, 'Voeding Synology DS214', 10), P.mpRow(18, 'Synology DS214 2x 4TB', 160), P.mpRow(1, 'Synology NAS DS214', 75), P.mpRow(19, 'Gezocht: Synology DS214', 40)];
let wall = false, mode = 'ok'; const web = await P.play([
  [/marktplaats\.nl\/q\//, u => mode === 'wall' ? { status: 403 } : mode === 'odd' ? '<html>anders</html>' : P.mpSearch('x', /ds214/i.test(u) ? rows : [])], [/marktplaats\.nl\/v\/.*m1-/, P.mpAd()], [/marktplaats\.nl\/v\/.*m2-/, P.mpAd({ id: 'm2', title: 'Synology DS214', euro: 15, years: 0, since: '3 dagen', reviews: 0, photos: 1, send: 'Verzenden', text: 'Alleen vooraf betalen, stuur een whatsapp naar 06-12345678 <img src=x onerror=alert(1)>' })], [/marktplaats\.nl\/v\/.*m3-/, P.mpAd({ id: 'm3', title: 'Synology DS214', type: 'FAST_BID', euro: 0, bids: [20, 35] })], [/marktplaats\.nl\/v\/.*m404-/, '<h1>Niet gevonden</h1>'],
  [/tweakers\.net\/aanbod\/zoeken/, () => wall ? { status: 302, headers: { location: 'https://myprivacy.dpgmedia.nl/consent' } } : P.twSearch([{ id: 901, title: 'Synology DS214', text: 'zonder schijven', price: '€ 45,-' }, { id: 902, title: 'Synology DS214 met 2x 3TB', text: 'x', price: '€ 120,-' }, { id: 903, title: 'Synology DS216', text: 'x', price: '€ 70,-' }])], [/dpgmedia/, '<h1>Cookies</h1><a href="https://tweakers.net/aanbod/zoeken/?keyword=ds214">Akkoord</a>'], [/tweakers\.net\/aanbod\/77\//, P.twAd()],
  [/tweakers\.net\/pricewatch\/zoeken/, P.pwSearch([{ id: 5, title: 'Synology DiskStation DS214, Synology schijven (4TB)', price: '€ 499,-' }, { id: 6, title: 'Synology DiskStation DS214, zonder harde schijven', price: '€ 249,-' }])],
  [/ebay\.nl\/sch\//, P.ebSearch([{ id: 111111111111, title: 'Synology DS214 NAS ohne Festplatten', price: 'EUR 48,00' }, { id: 111111111112, title: 'Synology DS214 Netzteil', price: 'EUR 12,00' }, { id: 111111111113, title: 'Synology DS214', price: 'US $40.00', from: 'Verenigde Staten' }])], [/ebay\.nl\/itm\//, P.ebAd()], [/winkel\.test/, P.shop()], [/leeg\.test/, '<h1>Niets</h1>']]);
const b = await edge({ args: web.args }); let p, win; const shot = (n, t = p) => t.shot(path.join(root, 'out/shots', n + '.png'));
const ids = () => p.js(`chrome.tabs.query({}).then(l=>l.map(x=>({id:x.id,url:x.url??'',active:x.active})))`), judge = async re => { const l = await ids(), x = l.findLast(x => re.test(x.url)) ?? l.at(-1); await p.js(`chrome.storage.session.set({go:{tab:${x.id},win:${win},at:Date.now()}})`); await sleep(500); await p.until(`document.querySelector('.ad h1,.empty h1')&&!document.querySelector('.spin')`, 12000); await sleep(250); return p.js('document.body.innerText'); }, text = () => p.js('document.body.innerText'), click = async (sel, i = 0) => { await p.js(`document.querySelectorAll(${JSON.stringify(sel)})[${i}].click()`); await sleep(300); }, type = async v => { await p.js(`(()=>{const i=document.getElementById('term');i.value=${JSON.stringify(v)};i.closest('form').requestSubmit()})()`); await sleep(400); await p.until(`!document.querySelector('.spin')`, 9000); await sleep(200); };
try {
  p = await b.tab(b.url('ui/panel.html')); await p.size(420, 860); win = await p.js('chrome.windows.getCurrent().then(w=>w.id)'); await p.js(`chrome.storage.local.set({cfg:{lang:'nl'}})`); await sleep(300);
  has('start', await text(), /typ|zoek/i); const before = web.log.length; await sleep(500); is('nothing without a click', web.log.slice(before).filter(x => !/pic|favicon/.test(x.url)).length, 0);

  const PARTS = {
  // ------ ads
  async ads() {
  // 1. An ordinary ad
  const ad = await b.tab('https://www.marktplaats.nl/v/computers/nas/m1-synology'); let s = await judge(/m1-/); if (part === 'ads') await shot('1-marktplaats');
  has('title', s, /Synology NAS DS214/); has('price', s, /€ 75/); has('verdict', s, /te duur/i); has('normal', s, /€ 55/); has('cheaper', s, /3 goedkoper/); has('seller', s, /4,8 van 5 \(31\)/); has('disks', s, /zonder schijven/); is('own ad not in it', await p.js(`[...document.querySelectorAll('.it')].some(x=>/m1-/.test(x.href))`), false);
  await p.js(`document.querySelectorAll('details').forEach(d=>d.open=true)`); await sleep(200); s = await text(); for (const re of [/Ander model|Andere uitvoering|ander type/i, /defect/i, /gezocht/i, /onderdeel|accessoire|los/i]) has('left out', s, re);

  // 4. Change the product by hand
  await type('Synology DS999'); s = await text(); has('no results', s, /0 van 0|niets|geen/i); await type('Synology DS214'); has('again', await text(), /3 goedkoper/);
  // 9. Marktplaats says no, or looks different
  mode = 'wall'; await type('Synology DS215'); has('refused', await text(), /Open en lees/); is('one try only', web.log.filter(x => /DS215/.test(x.url)).length, 1); mode = 'odd'; await type('Synology DS220'); has('other page', await text(), /Open en lees/); mode = 'ok';
  },
  // ------ tabs
  async tabs() {
  // 1. An ordinary ad
  const ad = await b.tab('https://www.marktplaats.nl/v/computers/nas/m1-synology'); let s = await judge(/m1-/); await shot('1-marktplaats');
  has('title', s, /Synology NAS DS214/); has('price', s, /€ 75/); has('verdict', s, /te duur/i); has('normal', s, /€ 55/); has('cheaper', s, /3 goedkoper/); has('seller', s, /4,8 van 5 \(31\)/); has('disks', s, /zonder schijven/); is('own ad not in it', await p.js(`[...document.querySelectorAll('.it')].some(x=>/m1-/.test(x.href))`), false);
  await p.js(`document.querySelectorAll('details').forEach(d=>d.open=true)`); await sleep(200); s = await text(); for (const re of [/Ander model|Andere uitvoering|ander type/i, /defect/i, /gezocht/i, /onderdeel|accessoire|los/i]) has('left out', s, re);

  // 2. The other sites, in a tab
  const n = web.log.length; wall = true; await click('.src .btn:not(.bare)', 0); await sleep(1800); s = await text(); has('cookie wall', s, /cookie|tabblad|Ga erheen/i); wall = false; const ct = (await b.targets()).find(t => /dpgmedia/.test(t.url)); is('cookie page open', !!ct); if (ct) { const c = await b.attach(ct.targetId); await c.js(`document.querySelector('a').click()`).catch(() => {}); await sleep(2200); } s = await text(); has('tweakers read', s, /Tweakers\s*1 van 3/); has('cheaper on tweakers', s, /€ 45/);
  await click('.src .btn:not(.bare)', 0); await sleep(1600); s = await text(); has('new price', s, /€ 249/); await click('.src .btn:not(.bare)', 0); await sleep(1600); s = await text(); has('ebay', s, /eBay\s*2 van 3/); has('ebay price', s, /€ 48/); await shot('2-alles');
  // 3. Going back, saving
  const back = await p.js(`[...document.querySelectorAll('button')].find(b=>/Terug/.test(b.innerText))?.click()??1`); await sleep(500); is('back to the ad', (await ids()).find(x => x.active && /m1-/.test(x.url)) != null); await p.js(`[...document.querySelectorAll('.foot .btn')].at(0).click()`); await sleep(400); has('saved', await text(), /Bewaard/);
  },
  // ------ kinds
  async kinds() {
  // 5. A strange ad: signs, and no code from an ad may run
  let s; const odd = await b.tab('https://www.marktplaats.nl/v/x/m2-raar'); s = await judge(/m2-/); await shot('3-verdacht'); has('too cheap', s, /opvallend|goedkoop|laag/i); has('signs', s, /WhatsApp/i); has('prepay', s, /vooraf/i); has('new seller', s, /kort|nieuw/i); is('no img from text', await p.js(`!!document.querySelector('img[src="x"]')`), false); await p.js(`[...document.querySelectorAll('.foot .btn')].at(0).click()`); await sleep(300);
  // 6. Only bids
  await b.tab('https://www.marktplaats.nl/v/x/m3-bod'); s = await judge(/m3-/); has('bid', s, /bied|bod/i); has('highest bid', s, /€ 35/);
  // 7. Tweakers and eBay ads, a shop, other pages
  await b.tab('https://tweakers.net/aanbod/77/x.html'); s = await judge(/aanbod\/77/); await shot('4-tweakers'); has('tweakers ad', s, /€ 80/); has('tw state', s, /zo goed als nieuw/i); has('tw seller', s, /4,9 van 5 \(42\)/); has('tw new', s, /€ 299/); has('tw place', s, /Amsterdam/);
  await b.tab('https://www.ebay.nl/itm/222222222222'); s = await judge(/itm\/2222/); await shot('5-ebay'); has('ebay ad', s, /€ 60/); has('ebay seller', s, /98,5%/); has('ebay place', s, /Keulen/);
  await b.tab('https://www.marktplaats.nl/v/x/m404-weg'); s = await judge(/m404/); has('gone', s, /weg|niet meer|bestaat/i); await b.tab('https://www.marktplaats.nl/q/ds214/'); s = await judge(/\/q\//); has('list page', s, /advertentie/i);
  await b.tab('https://winkel.test/p'); s = await judge(/winkel/); is('shop without a click on the icon stays closed', /€ 249/.test(s), false);
  },
  // ------ saved
  async saved() {
  await b.tab('https://www.marktplaats.nl/v/computers/nas/m1-synology'); let s = await judge(/m1-/); await click('.foot .btn'); await b.tab('https://www.marktplaats.nl/v/x/m2-raar'); s = await judge(/m2-/); await click('.foot .btn');
  // 8. The saved list and comparing
  await click('.top .btn', 1); await sleep(300); s = await text(); has('list', s, /Bewaard/); is('two saved', await p.js(`document.querySelectorAll('.sv').length`), 2); await click('.sv input', 0); await click('.sv input', 1); await p.js(`[...document.querySelectorAll('.hd .btn')].at(-1).click()`); await sleep(300); is('table', await p.js(`document.querySelectorAll('table tr').length`), 9); await shot('6-vergelijk');
  await p.js(`[...document.querySelectorAll('.hd .btn')].at(-1).click()`); await sleep(200); await click('.sv .btn', 0); is('removed', await p.js(`document.querySelectorAll('.sv').length`), 1); await click('.toast button'); is('undone', await p.js(`document.querySelectorAll('.sv').length`), 2); await click('.top .btn', 1);
  // 10. Narrow, and in English and light
  for (const w of [300, 340, 600]) { await p.size(w, 800); await sleep(120); is('fits ' + w, await p.js('document.documentElement.scrollWidth<=innerWidth')); } await p.size(420, 860); await p.js(`chrome.storage.local.set({cfg:{lang:'en',theme:'light'}})`); await judge(/m1-/); await shot('7-english-light'); s = await text(); has('english', s, /Seller/); is('no dutch left', /Verkoper\b|Tweedehands|Bewaar|goedkoper/.test(s), false);
  },
  // ------ watch
  async watch() {
    // Notifications are caught in the background, so the test can read them.
    const w = await b.worker(); await w.js(`(()=>{self.told=[];chrome.notifications.create=(id,o)=>{told.push([id,o.title,o.message]);return Promise.resolve(id)}})()`); const told = () => w.js('self.told'), put = async (id, v) => { await p.js(`(()=>{const i=document.getElementById('${id}');i.focus();i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('input',{bubbles:true}))})()`); }, stored = () => p.js(`chrome.storage.local.get('watches').then(x=>x.watches)`), ring = async () => { await p.js(`chrome.alarms.create('watch',{when:Date.now()})`); await sleep(1800); }, older = () => p.js(`chrome.storage.local.get('watches').then(x=>chrome.storage.local.set({watches:x.watches.map(w=>({...w,last:Date.now()-25*36e5}))}))`);
    is('no alarm without a product', await p.js(`chrome.alarms.get('watch').then(x=>!!x)`), false);
    await click('.top .btn', 0); has('empty', await text(), /Zet hier een product in/); await click('#w-new'); await put('w-term', 'Synology DS214'); await put('w-price', '45'); await click('#w-every-12'); is('typed text stays', await p.js(`document.getElementById('w-term').value+document.getElementById('w-price').value`), 'Synology DS21445'); await shot('8-prijswacht-nieuw'); await click('#w-ok'); await p.until(`/Gekeken/.test(document.body.innerText)&&!document.querySelector('.spin')`, 9000); await sleep(300);
    let s = await text(); has('row', s, /onder € 45 of 15% onder normaal · 2 keer per dag/i); has('lowest now', s, /€ 50/); is('nothing said when you look yourself', await told(), []); is('alarm is there', await p.js(`chrome.alarms.get('watch').then(x=>x?.periodInMinutes)`), 30); let one = (await stored())[0]; is('saved', [one.price, one.every, one.deal, one.low], [4500, 12, true, 5000]);
    // Not time yet: then nothing happens at all.
    await p.js(`chrome.storage.local.set({cfg:{lang:'nl',hours:{from:0,to:0}}})`); const n = web.log.length; await ring(); is('not too often', web.log.slice(n).filter(x => /\/q\//.test(x.url)).length, 0);
    // A cheap one comes in. The page is kept for ten minutes, so a fresh background is needed to see it.
    rows.push(P.mpRow(30, 'Synology DS214 zonder schijven', 40, { place: 'Breda' })); const fresh = async () => { await w.js('chrome.storage.local.get().then(()=>1)'); }; await fresh(); await older(); await p.js(`chrome.storage.local.get('watches').then(x=>chrome.storage.local.set({watches:x.watches.map(w=>({...w,term:'Synology  DS214'}))}))`); await ring(); let l = await told(); is('told once', l.length, 1); has('message', (l[0] ?? []).join(' | '), /m30-iets \| Synology\s+DS214: € 40 \| 2\d% onder normaal .*Breda/); is('badge', await w.js(`chrome.action.getBadgeText({})`), '');
    await older(); await p.js(`chrome.storage.local.get('watches').then(x=>chrome.storage.local.set({watches:x.watches.map(w=>({...w,term:'synology DS214'}))}))`); await ring(); is('not told twice', (await told()).length, 1); await shot('9-prijswacht'); has('hit', await text(), /€ 40/);
    // Switched off: no looking. All notifications off: no looking either.
    await click('.wt .tg', 0); is('off', (await stored())[0].on, false); await sleep(300); is('alarm gone', await p.js(`chrome.alarms.get('watch').then(x=>!!x)`), false); await click('.wt .tg', 0); await p.js(`chrome.storage.local.set({cfg:{lang:'nl',watch:false}})`); await sleep(400); is('all off', await p.js(`chrome.alarms.get('watch').then(x=>!!x)`), false); has('says so', await text(), /staan uit/); await p.js(`chrome.storage.local.set({cfg:{lang:'nl',hours:{from:0,to:0}}})`); await sleep(300);
    // The site says no: a calm message, and no new try before the next turn.
    mode = 'wall'; await older(); await p.js(`chrome.storage.local.get('watches').then(x=>chrome.storage.local.set({watches:x.watches.map(w=>({...w,term:'Synology DS215'}))}))`); const k = web.log.length; await ring(); await ring(); is('one try', web.log.slice(k).filter(x => /\/q\//.test(x.url)).length, 1); has('says it', await text(), /liet FairMark er even niet door/); mode = 'ok';
    // Change, nothing chosen, remove, undo
    await p.js(`[...document.querySelectorAll('.wt .acts .btn')].find(b=>/Aanpassen/.test(b.title)).click()`); await sleep(200); await put('w-price', ''); await click('#w-deal'); await click('#w-ok'); has('needs a choice', await text(), /Kies een prijs/); await put('w-price', '1.250,50'); await click('#w-ok'); await sleep(900); is('new price', (await stored())[0].price, 125050); await p.js(`[...document.querySelectorAll('.wt .acts .btn')].find(b=>/Verwijder/.test(b.title)).click()`); await sleep(300); is('gone', (await stored()).length, 0); await click('.toast button'); is('back', (await stored()).length, 1);
    // From a search straight to the watch, with a price filled in
    await click('.top .btn', 0); await type('Synology DS214'); await click('#eye'); has('filled in', await p.js(`document.getElementById('w-term').value+'|'+document.getElementById('w-price').value`), /Synology DS214\|4\d/); for (const x of [300, 420]) { await p.size(x, 800); await sleep(100); is('fits ' + x, await p.js('document.documentElement.scrollWidth<=innerWidth')); } await click('.top .btn', 0);
  },
  // ------ storm
  async storm() {
    const m1 = await b.tab('https://www.marktplaats.nl/v/x/m1-a'), m2 = await b.tab('https://www.marktplaats.nl/v/x/m2-a'), m3 = await b.tab('https://www.marktplaats.nl/v/x/m3-a'), l = await ids(), id = r => l.find(x => r.test(x.url)).id, go = async i => p.js(`chrome.storage.session.set({go:{tab:${i},win:${win},at:Date.now()}})`);
    // Quickly from one ad to another: only the last one counts
    for (let i = 0; i < 6; i++) { await go(id([/m1-/, /m2-/, /m3-/][i % 3])); await sleep(40 * i); } await go(id(/m2-/)); await sleep(700); await p.until(`!document.querySelector('.spin')`, 9000); has('last one wins', await text(), /€ 15\b/);
    // The ad is closed while it searches
    await go(id(/m3-/)); await sleep(30); await m3.close(); await sleep(1500); is('still alive', /FairMark/.test(await text()));
    // Odd things in the search box
    for (const v of ['<img src=x onerror=alert(1)>', 'é😀ß "\'\\ %00 %', '../../..', 'a'.repeat(5000), '   ', '+++', '٣']) { await type(v); } is('no code from the box', await p.js(`!!document.querySelector('img[src="x"]')`), false); is('only the search page', web.log.filter(x => /marktplaats/.test(x.url) && !/marktplaats\.nl\/(q|v|pic|favicon)/.test(x.url)).map(x => x.url), []);
    // The button itself. A test cannot make a real click, so the side panel is refused, and then a window of its own has to open.
    await p.go(b.url('ui/options.html')); const w = await b.worker(), press = () => w.js(`chrome.tabs.query({}).then(l=>chrome.action.onClicked.dispatch(l.find(x=>/m1-/.test(x.url??''))))`); await press(); await sleep(2500); const pop = (await b.targets()).filter(t => /panel\.html\?win=/.test(t.url)); is('window opened', pop.length, 1); if (pop.length) { const q = await b.attach(pop[0].targetId); has('it judges at once', await q.until(`/€ 75/.test(document.body.innerText)&&document.body.innerText`, 6000), /Synology NAS DS214/); await press(); await sleep(1200); is('not a second window', (await b.targets()).filter(t => /panel\.html\?win=/.test(t.url)).length, 1); await q.close(); } await p.go(b.url('ui/panel.html')); await sleep(500); await go(id(/m1-/)); await sleep(900);
    // Press everything, in any order
    let k = 7; for (let i = 0; i < 160; i++) { k = (k * 1103515245 + 12345) & 0x7fffffff; await p.js(`(()=>{const l=[...document.querySelectorAll('button,summary,input[type=checkbox]')].filter(b=>!b.disabled&&!/Open|Ga erheen|Terug naar de adv|tabblad/.test(b.innerText)&&!/Instellingen/.test(b.title)&&!b.closest('.src'));if(l.length)l[${k}%l.length].click()})()`); if (i % 20 === 19) await sleep(150); } await sleep(600); is('still draws', await p.js(`!!document.querySelector('.top b')&&document.body.innerText.length>40`)); is('fits', await p.js('document.documentElement.scrollWidth<=innerWidth')); if (await p.js(`!document.getElementById('term')`)) await click('.top .btn', (await p.js(`document.querySelectorAll('.top .btn')[0].getAttribute('aria-pressed')`)) === 'true' ? 0 : 1);
    is('calm', web.log.filter(x => /marktplaats\.nl\/q\//.test(x.url)).length < 25);
  },
  }; await PARTS[part]();
  // What left the browser?
  await p.js(`chrome.storage.local.set({cfg:{postcode:'1234 AB',radius:25}})`); await type('Synology DS214'); const all = web.log.map(x => decodeURIComponent(x.url)); is('postcode stays here', all.some(u => /1234/.test(u)), false); const ours = web.log.filter(x => /marktplaats\.nl\/q\//.test(x.url) && x.headers['sec-fetch-dest'] === 'empty'); is('no cookies', ours.some(x => x.headers.cookie), false); console.log('hosts:', [...new Set(all.map(u => u.split('/')[0]))].filter(h => !/(microsoft|office|skype|bing|google)\.com$/.test(h)).join(' '));
  is('errors', b.seen.filter(e => !/404|net::|403/.test(e)), []);
} catch (e) { bad++; console.log('CRASH', e.stack); await shot('crash').catch(() => {}); } finally { await b.stop(); web.stop(); }
console.log(`${ok} good, ${bad} wrong`); process.exit(bad ? 1 : 0);
