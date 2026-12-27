// The light ad blocker. On until you turn it off, for everything or for one site, and only on the sites that FairMark supports: nothing happens on any other page.
// The browser itself refuses the addresses below, so FairMark does not get to see what you open. The empty places are hidden with a bit of CSS.
import { api, ADS, getCfg } from './shared.js';
import { HOSTS, allowed } from './sites.js';
const COMPANIES = ['doubleclick.net', 'googlesyndication.com', 'googletagservices.com', 'googleadservices.com', '2mdn.net', 'syndicatedsearch.goog', 'adtrafficquality.google', 'adnxs.com', 'adsdk.microsoft.com', 'relevant-digital.com', 'optoutadvertising.com', 'brandmetrics.com', 'crwdcntrl.net', 'scorecardresearch.com', 'advertising-cdn.dpgmedia.cloud', 'api-dpg-advertising-lotame-id.dpgmedia.net', 'ads.pexi.nl', 'ebayadservices.com', 'criteo.com', 'criteo.net', 'amazon-adsystem.com', 'rubiconproject.com', 'pubmatic.com', 'openx.net', 'casalemedia.com', 'indexww.com', 'taboola.com', 'outbrain.com', 'teads.tv', 'adform.net', 'smartadserver.com', 'id5-sync.com', '3lift.com', 'sharethrough.com', 'adsrvr.org', '360yield.com', 'bidswitch.net', 'moatads.com', 'adsafeprotected.com', 'doubleverify.com'];
// These put cookies on your computer to follow you, also through the site's own address. What a site needs itself, such as signing in and its check for robots, is not in here.
const TRACKERS = ['googletagmanager.com', 'google-analytics.com', 'analytics.google.com', 'tagmanager.marktplaats.nl', 'tagmanager.2dehands.be', 'gemius.pl', 'analytics.ahrefs.com', 'promptwatch.com', 'connect.facebook.net', 'bat.bing.com', 'clarity.ms', 'hotjar.com', 'hotjar.io', 'analytics.tiktok.com', 'ct.pinterest.com', 's.pinimg.com', 'snap.licdn.com', 'px.ads.linkedin.com', 'sc-static.net', 'tr.snapchat.com', 'demdex.net', 'omtrdc.net', 'quantserve.com', 'mathtag.com'];
const ASKS = { marktplaats: 'marktplaats', '2dehands': 'marktplaats', ebay: 'ebay', leapp: 'leapp' };
const LOOKS = { marktplaats: 'marktplaats', '2dehands': 'marktplaats', tweakers: 'tweakers', ebay: 'ebay' }, ID = 'ads-';
const host = s => new URL(HOSTS[s].replace(/\*$/, '')).host.replace(/^www\./, '');

async function set() {
  const c = await getCfg(), sites = []; if (c.ads) for (const s of ADS) if (c.adSites[s] && await allowed(s)) sites.push(s);
  const rules = sites.length ? [{ id: 1, priority: 1, action: { type: 'block' }, condition: { requestDomains: c.cookies ? [...COMPANIES, ...TRACKERS] : COMPANIES, initiatorDomains: [...new Set(sites.map(host))] } }] : [];
  await api.declarativeNetRequest.updateDynamicRules({ removeRuleIds: (await api.declarativeNetRequest.getDynamicRules()).map(r => r.id), addRules: rules });
  const old = (await api.scripting.getRegisteredContentScripts()).filter(x => x.id.startsWith(ID)).map(x => x.id); if (old.length) await api.scripting.unregisterContentScripts({ ids: old });
  const css = s => [LOOKS[s] && `content/ads-${LOOKS[s]}.css`, c.cookies && ASKS[s] && `content/cookies-${ASKS[s]}.css`].filter(Boolean);
  const looks = sites.map(s => ({ id: ID + s, matches: [HOSTS[s]], js: ['content/quiet.js'], ...(css(s).length ? { css: css(s) } : {}), runAt: 'document_start' })); if (looks.length) await api.scripting.registerContentScripts(looks);
}
// One after the other, or two changes at once would undo each other.
let last = Promise.resolve(); export const ads = () => last = last.then(set).catch(e => console.warn('ads', e.message));
