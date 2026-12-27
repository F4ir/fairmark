// The light ad blocker. On until you turn it off, for everything or for one site, and only on the sites that FairMark supports: nothing happens on any other page.
// The browser itself refuses the addresses below, so FairMark does not get to see what you open. The empty places are hidden with a bit of CSS.
import { api, ADS, getCfg } from './shared.js';
import { HOSTS, allowed } from './sites.js';
const COMPANIES = ['doubleclick.net', 'googlesyndication.com', 'googletagservices.com', 'googleadservices.com', '2mdn.net', 'syndicatedsearch.goog', 'adtrafficquality.google', 'adnxs.com', 'adsdk.microsoft.com', 'relevant-digital.com', 'optoutadvertising.com', 'brandmetrics.com', 'crwdcntrl.net', 'scorecardresearch.com', 'advertising-cdn.dpgmedia.cloud', 'api-dpg-advertising-lotame-id.dpgmedia.net', 'ads.pexi.nl', 'ebayadservices.com', 'criteo.com', 'criteo.net', 'amazon-adsystem.com', 'rubiconproject.com', 'pubmatic.com', 'openx.net', 'casalemedia.com', 'indexww.com', 'taboola.com', 'outbrain.com', 'teads.tv', 'adform.net', 'smartadserver.com', 'id5-sync.com', '3lift.com', 'sharethrough.com', 'adsrvr.org', '360yield.com', 'bidswitch.net', 'moatads.com', 'adsafeprotected.com', 'doubleverify.com'];
const LOOKS = { marktplaats: 'marktplaats', '2dehands': 'marktplaats', tweakers: 'tweakers', ebay: 'ebay' }, ID = 'ads-';
const host = s => new URL(HOSTS[s].replace(/\*$/, '')).host.replace(/^www\./, '');

async function set() {
  const c = await getCfg(), sites = []; if (c.ads) for (const s of ADS) if (c.adSites[s] && await allowed(s)) sites.push(s);
  const rules = sites.length ? [{ id: 1, priority: 1, action: { type: 'block' }, condition: { requestDomains: COMPANIES, initiatorDomains: [...new Set(sites.map(host))] } }] : [];
  await api.declarativeNetRequest.updateDynamicRules({ removeRuleIds: (await api.declarativeNetRequest.getDynamicRules()).map(r => r.id), addRules: rules });
  const old = (await api.scripting.getRegisteredContentScripts()).filter(x => x.id.startsWith(ID)).map(x => x.id); if (old.length) await api.scripting.unregisterContentScripts({ ids: old });
  const looks = sites.map(s => ({ id: ID + s, matches: [HOSTS[s]], js: ['content/quiet.js'], ...(LOOKS[s] ? { css: [`content/ads-${LOOKS[s]}.css`] } : {}), runAt: 'document_start' })); if (looks.length) await api.scripting.registerContentScripts(looks);
}
// One after the other, or two changes at once would undo each other.
let last = Promise.resolve(); export const ads = () => last = last.then(set).catch(e => console.warn('ads', e.message));
