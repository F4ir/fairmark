// Reads the page that is open: an ad, or a page with search results. Runs only after a click on the button, or in a search tab that you opened from FairMark.
// The window of FairMark uses the same file, to read a Marktplaats search page as text. Nothing is sent anywhere from here.
globalThis.fairmarkRead ??= (() => {
  const txt = e => (e?.innerText ?? e?.textContent ?? '').replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').trim();
  const q = (s, r = document) => r.querySelector(s), qa = (s, r = document) => [...r.querySelectorAll(s)];
  const safe = (f, no) => { try { return f() ?? no; } catch { return no; } };
  const cut = (s, n) => String(s ?? '').slice(0, n), web = (u, base) => { if (!u) return ''; try { const x = new URL(String(u).trim(), base ?? location.href); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
  const num = s => { const m = /\d+(?:[.,]\d+)?/.exec(s ?? ''); return m ? +m[0].replace(',', '.') : null; };
  // 1.038 reviews, 41,2K, 12.7K, 1,2 mln
  const count = s => { const m = /(\d[\d.,]*)\s*(k|m|mln|tsd|mio)?\b/i.exec(s ?? ''); if (!m) return null; if (m[2]) return Math.round(+m[1].replace(',', '.') * (/^(k|tsd)$/i.test(m[2]) ? 1e3 : 1e6)); return +m[1].replace(/[.,]/g, ''); };
  const cents = s => { const t = ' ' + String(s ?? '').replace(/\u00a0/g, ' '), m = /[^\d.,](\d{1,3}(?:[. ]\d{3})+(?:,(?:\d{1,2}|-+))?|\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:[.,](?:\d{1,2}|-+))?)(?!\d)/.exec(t); if (!m) return null; const n = m[1].replace(/[,.]-+$/, '').replace(/ /g, ''), d = /[.,](\d{1,2})$/.exec(n), c = Math.round((+(d ? n.slice(0, -d[0].length) : n).replace(/[.,]/g, '') + (d ? +`0.${d[1]}` : 0)) * 100); return Number.isFinite(c) && c < 1e10 ? c : null; };
  const coin = s => /\bUS\s?\$|USD|^\s*\$/.test(s) ? 'USD' : /£|GBP/.test(s) ? 'GBP' : /€|EUR/.test(s) ? 'EUR' : /CHF/.test(s) ? 'CHF' : /PLN|zł/.test(s) ? 'PLN' : '';
  const MONTHS = { jan: 0, feb: 1, mrt: 2, maa: 2, mar: 2, apr: 3, mei: 4, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, okt: 9, oct: 9, nov: 10, dec: 11 };
  const day = s => { const m = /(\d{1,2})\s+([a-z]{3})[a-z]*\.?\s+(\d{4})/i.exec(s ?? ''); const mo = m && MONTHS[m[2].toLowerCase()]; return m && mo != null ? Date.UTC(+m[3], mo, +m[1]) : null; };
  const host = location.hostname, site = /(^|\.)marktplaats\.nl$/.test(host) ? 'marktplaats' : /(^|\.)(2dehands|2ememain)\.be$/.test(host) ? '2dehands' : /(^|\.)tweakers\.net$/.test(host) ? 'tweakers' : /(^|\.)ebay\.[a-z.]+$/.test(host) ? 'ebay' : 'shop';

  // ---- Marktplaats and 2dehands: the page carries its own data along.
  const after = (s, mark) => { const i = s.indexOf(mark); if (i < 0) return null; let a = s.indexOf('{', i), deep = 0, str = false; for (let k = a; k < s.length; k++) { const c = s[k]; if (str) { if (c === '\\') k++; else if (c === '"') str = false; } else if (c === '"') str = true; else if (c === '{') deep++; else if (c === '}' && !--deep) return JSON.parse(s.slice(a, k + 1)); } return null; };
  const KIND = { FIXED: 'FIXED', MIN_BID: 'ASK', FAST_BID: 'BID', FREE: 'FREE', RESERVED: 'NONE', SEE_DESCRIPTION: 'NONE', ON_REQUEST: 'NONE', NOTK: 'NONE', EXCHANGE: 'SWAP', CREDIBLE_BID: 'BID' };
  const mpPrice = p => { const kind = KIND[p?.priceType] ?? 'NONE', c = Number.isFinite(p?.priceCents) && p.priceCents > 0 ? p.priceCents : null; return { cents: kind === 'FIXED' || kind === 'ASK' ? c : kind === 'FREE' ? 0 : null, kind: c == null && (kind === 'FIXED' || kind === 'ASK') ? 'NONE' : kind, coin: 'EUR' }; };
  const ship = s => { const p = String(s ?? '').toLowerCase(); return { pickup: p ? /ophalen|enlever|pick/.test(p) : null, send: p ? /verzend|post|envo|bezorg/.test(p) : null, cost: null }; };
  function mpItem(l, home) {
    const a = k => (l.attributes ?? []).concat(l.extendedAttributes ?? []).find(x => x.key === k)?.value ?? '', lo = l.location ?? {};
    return { site: home.includes('2dehands') ? '2dehands' : 'marktplaats', id: cut(l.itemId, 40), title: cut(l.title, 300), text: cut(l.categorySpecificDescription || l.description, 600), url: web(l.vipUrl, home), price: mpPrice(l.priceInfo), stateLabel: cut(a('condition'), 60), shipping: ship(a('delivery')), place: cut(lo.cityName, 80), lat: lo.latitude ?? null, lon: lo.longitude ?? null, country: lo.abroad ? cut(lo.countryName, 40) : '', image: web(l.pictures?.[0]?.mediumUrl ?? l.imageUrls?.[0], home), date: cut(l.date, 30), reserved: !!l.reserved, ad: !!l.priorityProduct && l.priorityProduct !== 'NONE', seller: { id: cut(l.sellerInformation?.sellerId, 40), business: !!l.sellerInformation?.showWebsiteUrl } };
  }
  const mpList = (j, home) => { const r = j?.props?.pageProps?.searchRequestAndResponse; if (!r || !Array.isArray(r.listings)) return null; return { type: 'list', total: r.totalResultCount ?? r.listings.length, query: r.searchRequest?.searchQuery ?? '', items: [...(r.topBlock ?? []), ...r.listings].filter(l => l?.itemId && l.title).map(l => safe(() => mpItem(l, home))).filter(x => x?.url) }; };
  // The search page as text, fetched by the window of FairMark. No page is built from it, only the data is taken out.
  const mpHtml = (html, home) => { const m = /<script[^>]+id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(html); return m ? safe(() => mpList(JSON.parse(m[1]), home), null) : null; };
  function mpAd() {
    const s = qa('script:not([src])').find(x => x.textContent.includes('window.__CONFIG__')), l = safe(() => after(s.textContent, 'window.__CONFIG__').listing); if (!l?.title) return null;
    const attrs = qa('[class*="Attributes-module-item"]').map(e => [txt(q('[class*="label"]', e)), txt(q('[class*="value"]', e))]).filter(x => x[0] && x[1]).slice(0, 40), dim = k => (l.customDimensions ?? []).find(x => x.index === k)?.value;
    const side = txt(q('#seller-sidebar-root')) + '\n' + txt(q('#seller-info-expanded-root')), r = /(\d[.,]\d|\d)\s*·?\s*\(?\s*([\d.]+)\s+(?:reviews?|beoordeling|avis|évaluation)/i.exec(side.replace(/\n/g, ' ')), se = l.seller ?? {}, lo = se.location ?? {}, d = se.activeSinceDiff ?? '', n = num(d);
    const costs = safe(() => Object.values(JSON.parse(dim('shipping_price'))).filter(x => x > 0), []), high = (l.bidsInfo?.bids ?? []).map(b => b.value ?? b.amount ?? b.bidAmount ?? b.price ?? 0).filter(Number.isFinite), sh = ship(l.shippingInformation?.deliveryType?.attributeValueLabel ?? dim('shipping_method'));
    const p = mpPrice(l.priceInfo);
    return { type: 'ad', site, id: cut(l.itemId, 40), title: cut(l.title, 300), text: cut(txt(q('[data-collapsable="description"]') ?? q('[class*="Description-module-description"]')), 12000), url: location.origin + location.pathname, category: cut(l.category?.name, 80), price: p,
      bids: { on: !!l.bidsInfo?.isBiddingEnabled, count: l.bidsInfo?.bids?.length ?? 0, high: high.length ? Math.max(...high) : null, min: l.bidsInfo?.currentMinimumBid ?? null }, reserved: !!l.isReserved, attrs, stateLabel: cut(attrs.find(a => /^(conditie|staat|état|etat)/i.test(a[0]))?.[1], 60),
      shipping: { ...sh, cost: costs.length ? Math.min(...costs) : null }, place: cut(lo.cityName, 80), lat: lo.latitude ?? null, lon: lo.longitude ?? null, country: lo.isAbroad ? cut(lo.countryName, 40) : '', photos: l.gallery?.imageUrls?.length ?? qa('[class*="Thumbnails-module-item"]').length, image: web(safe(() => l.gallery.imageUrls[0].replace('#', '82'), '')), posted: Date.parse(l.stats?.since) || null, views: l.stats?.viewCount ?? null, protect: !!l.buyersProtectionAllowed && !!sh.send,
      seller: { id: cut(se.id, 40), years: Number.isFinite(se.activeYears) ? se.activeYears : /jaar|an/.test(d) ? n : null, since: /maand|mois/.test(d) && n ? Date.now() - n * 2.63e9 : null, fresh: /(dag|dagen|week|weken|jour|semaine|vandaag|nieuw|net )/i.test(d) || se.activeYears === 0 && /\b[12] maand|\b1 mois/.test(d), rating: r ? num(r[1]) : null, max: 5, reviews: r ? count(r[2]) : null, business: se.sellerType ? se.sellerType !== 'CONSUMER' : !!se.sellerWebsiteUrl } };
  }

  // ---- Tweakers
  const twPrice = s => { const c = /\d/.test(s) ? cents(s) : null; return { cents: /gratis/i.test(s) ? 0 : c, kind: /gratis/i.test(s) ? 'FREE' : c ? /bod|bied/i.test(s) ? 'ASK' : 'FIXED' : /bied|bod/i.test(s) ? 'BID' : 'NONE', coin: 'EUR' }; };
  function twRows() {
    const items = []; for (const a of qa('p.title a[href*="/aanbod/"], .itemname a[href*="/aanbod/"], td a[href*="/aanbod/"][title]')) {
      const m = /\/aanbod\/(\d+)\//.exec(a.href), row = a.closest('tr, li, article'); if (!m || !row || items.some(x => x.id === m[1]) || !txt(a)) continue;
      const star = q('twk-star-rating', row)?.getAttribute('data-score') ?? '', who = txt(q('.location .subtitle, .subtitle', row)), price = txt(q('.vaprice, .price', row)), lead = txt(q('.lead', row)), rev = /\(([\d.]+)\)\s*$/.exec(who);
      items.push({ site, id: m[1], title: cut(a.getAttribute('title') || txt(a), 300), text: cut(lead.replace(/^[^-]{3,12}-\s*/, ''), 600), url: web(a.href), price: twPrice(price), stateLabel: '', shipping: { pickup: null, send: null, cost: null }, place: cut(txt(q('.city', row)).split('\n')[0], 80), lat: null, lon: null, country: '', image: web(q('img', row)?.src), date: cut(/^[^-]{3,12}(?=-)/.exec(lead)?.[0].trim(), 30), reserved: /gereserveerd/i.test(txt(row)), seller: { rating: num(star), max: 5, reviews: rev ? count(rev[1]) : null } });
    } return items;
  }
  function twNew() {
    const items = []; for (const row of qa('tr.largethumb, tr[data-product-edition-id], li')) {
      const a = q('a.editionName, .itemname a[href*="/pricewatch/"]', row); if (!a || items.some(x => x.url === a.href)) continue; const p = cents(txt(q('p.price, .price', row)));
      items.push({ title: cut(a.getAttribute('title') || txt(a), 300), url: web(a.href), cents: p, shops: count(txt(q('.shop-count', row))) });
    } return items;
  }
  function tweakers() {
    const path = location.pathname, m = /^\/aanbod\/(\d+)\//.exec(path);
    if (m) {
      const cells = qa('table.adDetails tr').map(r => [txt(q('th', r)), txt(q('td', r))]).filter(x => x[0] && x[1]), get = re => cells.find(c => re.test(c[0]))?.[1] ?? '', dl = qa('dl.adverteerder dt').map(d => [txt(d), txt(d.nextElementSibling)]), who = re => dl.find(d => re.test(d[0]))?.[1] ?? '';
      const send = get(/^verzending/i), price = get(/prijs|bod/i), cost = get(/^verzendkosten/i), place = who(/^locatie/i), zip = /(\d{4})\s?([A-Z]{2})?\b/.exec(place), map = /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(q('.sidebarLocation a[href*="maps"]')?.href ?? ''), h1 = txt(q('h1')), pw = q('a.specLink[href*="/pricewatch/"], .rbProductlist a[href*="/pricewatch/"]'), pwp = txt(q('.rbProductlist .price')), rate = q('dd.beoordeling, dl.adverteerder twk-star-rating');
      const spec = pw ? txt(q('.rbProductlist .desc')) : '', hist = who(/^history|^geschiedenis/i);
      return { type: 'ad', site, id: m[1], title: cut(h1.replace(/\s+(aangeboden|gevraagd|gezocht)\s*$/i, ''), 300), wanted: /\s(gevraagd|gezocht)\s*$/i.test(h1), text: cut(txt(q('#advertisementDescription .ugcContent, .ugcContent')), 12000), url: location.origin + path, category: '', price: twPrice(price), bids: { on: /bod|bied/i.test(get(/bied|bod/i)), count: 0, high: null, min: null }, reserved: /gereserveerd|verkocht/i.test(h1 + ' ' + txt(q('.adDetails .author'))), attrs: cells.slice(0, 30), stateLabel: cut(get(/^staat/i).split('\n')[0], 60),
        shipping: { pickup: send ? /ophalen/i.test(send) : null, send: send ? /post|verzend|koerier/i.test(send) : null, cost: /inclusief/i.test(cost) ? 0 : cents(cost) }, payment: cut(get(/^betaling/i), 200), warranty: /^ja/i.test(get(/^garantie/i)), age: num(get(/^leeftijd/i)), place: cut(place.replace(/^\d{4}\s?[A-Z]{2},?\s*/, '').split(',')[0], 80), postcode: zip ? zip[1] + (zip[2] ?? '') : '', lat: map ? +map[1] : null, lon: map ? +map[2] : null, country: /nederland/i.test(place) || !place ? '' : cut(place.split(',').pop().trim(), 40), photos: qa('.imageCarousel a, .imageCarousel img').length ? qa('.imageCarousel a[rel*="imageviewer"]').length || 1 : 0, image: web(q('.imageCarousel img')?.src ?? ''), posted: day(txt(q('.adDetails .author'))), views: count(/([\d.]+)\s+views/.exec(txt(q('.adDetails .author')))?.[1]), protect: false, product: cut(spec, 200), productUrl: pw ? web(pw.href.split('#')[0]) : '', newPrice: /\d/.test(pwp) ? cents(pwp) : null,
        seller: { id: /gallery\/(\d+)/.exec(q('.author a[href*="/gallery/"]')?.href ?? '')?.[1] ?? '', since: day(who(/^actief sinds/i)), rating: num(q('twk-star-rating', rate ?? document)?.getAttribute('data-score')), max: 5, reviews: count(/\(([\d.]+)\)/.exec(txt(rate?.closest('dd') ?? rate))?.[1]), ads: count(/([\d.]+)\s+advert/.exec(hist)?.[1]), business: qa('h2').some(h => /bedrijfsgegevens/i.test(txt(h))) } };
    }
    if (/^\/pricewatch\/\d+\//.test(path)) return { type: 'shop', site, title: cut(txt(q('h1')), 300), url: location.origin + path, price: { cents: cents(txt(q('.price, #listing .shop-price, td.shop-price'))), kind: 'FIXED', coin: 'EUR' }, image: '' };
    if (/pricewatch\/zoeken/.test(path)) return { type: 'new', site, items: twNew() };
    const rows = twRows(); if (rows.length || /\/aanbod\//.test(path)) return { type: 'list', site, total: count(/([\d.]+)\s+advertentie/.exec(txt(q('#contentArea, main') ?? document.body))?.[1]) ?? rows.length, items: rows };
    const fresh = twNew(); return fresh.length ? { type: 'new', site, items: fresh } : null;
  }

  // ---- eBay
  function ebayCards() {
    return qa('li.s-card, li.s-item').map(c => {
      const a = q('a[href*="/itm/"]', c), id = /\/itm\/(?:[^/]+\/)?(\d{9,})/.exec(a?.href ?? '')?.[1], h = q('.s-card__title, .s-item__title', c), title = txt(q('.su-styled-text, span[role=heading]', h ?? c) ?? h); if (!id || !title || /^shop on ebay$/i.test(title) || c.closest('[class*="carousel"]')) return null;
      const rows = qa('.s-card__attribute-row, .s-item__detail', c).map(txt), pr = txt(q('.s-card__price, .s-item__price', c)), sub = txt(q('.s-card__subtitle, .s-item__subtitle, .SECONDARY_INFO', c)), get = re => rows.find(r => re.test(r)) ?? '', send = get(/verzend|versand|shipping|postage|livraison|delivery/i), from = /^(?:van|aus|from|de|uit)\s+(.+)$/i.exec(get(/^(van|aus|from|uit) /i))?.[1] ?? '', who = /([\d.,]+)\s?%[^(]*\(([\d.,]+\s*[KM]?)\)/i.exec(rows.join(' ')), range = /\s(?:t\/m|tot|bis|to|à)\s/.test(pr), bid = !!get(/\b\d+\s+(?:bod|biedingen|biedingen|gebote?|bids?|offertes?)\b/i);
      return { site, id, title: cut(title, 300), text: '', url: `${location.origin}/itm/${id}`, price: { cents: range || bid ? null : cents(pr), kind: bid ? 'BID' : range ? 'NONE' : /voorstel|preisvorschlag|best offer/i.test(rows.join(' ')) ? 'ASK' : 'FIXED', coin: coin(pr) || 'EUR' }, stateLabel: cut(sub.split('|')[0].trim(), 60), shipping: { pickup: /ophalen|abhol|collection|pickup/i.test(rows.join(' ')) || null, send: !!send || null, cost: /gratis|kostenlos|free/i.test(send) ? 0 : cents(send) }, place: '', lat: null, lon: null, country: cut(from, 40), image: web(q('img', c)?.src ?? ''), date: '', reserved: false, seller: { percent: who ? num(who[1]) : null, reviews: who ? count(who[2]) : null, business: /zakelijk|gewerblich|business/i.test(sub) } };
    }).filter(Boolean);
  }
  function ebayAd() {
    const id = /\/itm\/(?:[^/]+\/)?(\d{9,})/.exec(location.pathname)?.[1], h = q('.x-item-title h1, h1.x-item-title__mainTitle'); if (!id || !h) return null;
    const ld = product() ?? {}, pr = txt(q('.x-price-primary, [data-testid="x-price-primary"], .x-bid-price')), near = txt(q('.x-price-approx__price')), specs = qa('.ux-layout-section--features dt').map(d => [txt(d), txt(d.nextElementSibling)]).filter(x => x[0] && x[1]).slice(0, 40), se = txt(q('.x-sellercard-atf')), store = txt(q('.x-store-information')), row = txt(q('.ux-labels-values--shipping')), cond = txt(q('.x-item-condition-text .ux-textspans, .x-item-condition-text')).split('\n')[0];
    const use = near && !/EUR|€/.test(pr) ? near : pr, bid = /\b(\d+)\s+(?:bod|biedingen|gebote?|bids?)\b/i.exec(txt(q('.x-bid-count')) || ''), fact = qa('.x-item-condition-desc, .ux-textspans--ITALIC').map(txt)[0] ?? '', LD = { NewCondition: 'Nieuw', UsedCondition: 'Gebruikt', RefurbishedCondition: 'Opgeknapt', DamagedCondition: 'Defect' }, c0 = Object.keys(LD).find(k => String(ld.offers?.itemCondition).includes(k));
    const pct = /([\d.,]+)\s?%/.exec(se + ' ' + store), rev = /\(([\d.,]+\s*[KM]?)\)/i.exec(se), loc = /(?:Bevindt zich in|Standort|Located in|Lieu où se trouve l'objet)\s*:\s*([^\n]+)/i.exec(row + '\n' + txt(q('.d-shipping-minview')))?.[1] ?? '', since = /(?:Lid sinds|Mitglied seit|Joined|Member since)[^\d\n]*(?:[a-z]{3,9}\.?\s+)?(\d{4})/i.exec(store + ' ' + txt(q('.d-stores-info-categories')))?.[1];
    return { type: 'ad', site, id, title: cut(txt(h).replace(/^(?:Details zu|Details about)\s+/, ''), 300), text: cut([fact, ...specs.filter(s => /opmerking|hinweis|notes|beschrij|kenmerk|feature/i.test(s[0])).map(s => s[1])].join('. '), 6000), partial: true, url: `${location.origin}/itm/${id}`, category: '', price: { cents: cents(use) ?? cents(ld.offers?.price ?? ''), kind: bid ? 'BID' : /voorstel|vorschlag|offer/i.test(pr) ? 'ASK' : 'FIXED', coin: coin(use) || ld.offers?.priceCurrency || 'EUR' }, bids: { on: !!bid, count: +(bid?.[1] ?? 0), high: bid ? cents(use) : null, min: null }, reserved: false, ended: /beëindigd|beendet|ended|verkocht|verkauft|\bsold\b/i.test(txt(q('.d-statusmessage, .x-alert, [data-testid="d-statusmessage"]'))), attrs: specs, brand: cut(specs.find(s => /^(merk|marke|brand)$/i.test(s[0]))?.[1], 40), stateLabel: cut(/^-+$|^$|niet opgegeven/i.test(cond) ? LD[c0] : cond, 60),
      shipping: { pickup: /ophalen|abholung|collection|pickup/i.test(row) || false, send: !/alleen ophalen|nur abholung/i.test(row), cost: /gratis|kostenlos|free/i.test(row.slice(0, 80)) ? 0 : cents(/(?:EUR|€|US \$|£)\s?[\d.,]+/.exec(row)?.[0] ?? '') }, place: cut(loc.split(',')[0], 80), country: cut(/,/.test(loc) ? loc.split(',').pop().trim() : '', 40), lat: null, lon: null, photos: Math.max(qa('.ux-image-grid-item, .ux-image-carousel-item[data-idx]').length, Array.isArray(ld.image) ? ld.image.length : ld.image ? 1 : 0), image: web((Array.isArray(ld.image) ? ld.image[0] : ld.image) ?? ''), posted: null, views: null, protect: true,
      seller: { id: '', years: since ? new Date().getFullYear() - +since : null, percent: pct ? num(pct[1]) : null, reviews: rev ? count(rev[1]) : null, sold: count(/([\d.,]+\s*[KM]?)\s+(?:objecten verkocht|items sold|verkaufte artikel)/i.exec(store)?.[1]), business: /zakelijk|gewerblich|business/i.test(se) } };
  }

  // ---- Any other shop: most of them describe the product for search engines.
  function product() {
    const all = qa('script[type="application/ld+json"]').flatMap(s => { const j = safe(() => JSON.parse(s.textContent)); return j ? [j].flat().flatMap(x => x['@graph'] ?? [x]) : []; }), is = x => [x?.['@type']].flat().includes('Product') || [x?.['@type']].flat().includes('ProductGroup');
    const p = all.find(is); if (!p) return null; let o = [p.offers ?? p.hasVariant?.[0]?.offers].flat()[0] ?? {}; if (o['@type'] === 'AggregateOffer') o = { ...o, price: o.lowPrice ?? o.price }; if (o.priceSpecification && o.price == null) o = { ...o, price: [o.priceSpecification].flat()[0]?.price, priceCurrency: [o.priceSpecification].flat()[0]?.priceCurrency }; return { ...p, offers: o };
  }
  function shop() { const p = product(), title = cut(typeof p?.name === 'string' ? p.name : '', 300); if (!title) return null; const v = p.offers.price, c = v == null ? null : typeof v === 'number' ? Math.round(v * 100) : /^\d+(\.\d+)?$/.test(v) ? Math.round(+v * 100) : cents(v), img = [p.image].flat()[0]; return { type: 'shop', site: 'shop', title, host: host.replace(/^www\./, ''), url: location.origin + location.pathname, brand: cut(typeof p.brand === 'string' ? p.brand : p.brand?.name, 40), used: /Used|Refurbished/.test(p.offers.itemCondition ?? ''), price: { cents: c > 0 ? c : null, kind: 'FIXED', coin: p.offers.priceCurrency || 'EUR' }, image: web(typeof img === 'string' ? img : img?.url ?? img?.contentUrl ?? '') }; }

  function page() {
    let r = null; const wall = /captcha|robot|zijn we je even kwijt|pardon our interruption|even geduld|access denied/i.test(document.title) || !!q('#captcha, .g-recaptcha, iframe[src*="captcha"]') && !q('li.s-card, h1.x-item-title__mainTitle');
    if (site === 'marktplaats' || site === '2dehands') { r = safe(mpAd); if (!r) { const n = q('#__NEXT_DATA__'); r = n ? safe(() => mpList(JSON.parse(n.textContent), location.origin)) : null; if (r) r.site = site; } if (!r && /\/(v|a)\//.test(location.pathname)) return { type: 'gone', site }; }
    else if (site === 'tweakers') r = safe(tweakers);
    else if (site === 'ebay') r = safe(ebayAd) ?? safe(() => { const items = ebayCards(); return items.length || /\/sch\//.test(location.pathname) ? { type: 'list', site, total: count(txt(q('.srp-controls__count-heading'))) ?? items.length, items } : null; });
    else r = safe(shop);
    return r ? { ...r, seen: document.visibilityState === 'visible' } : { type: wall ? 'wall' : 'none', site, seen: document.visibilityState === 'visible' };
  }
  return { page, mpHtml };
})();
