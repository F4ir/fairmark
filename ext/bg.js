// Opens the window when you click the icon, looks once a day if there is a new version, keeps an eye on the products in your price watch, and turns the ad blocker on or off. Nothing else happens in the background.
import './content/read.js';
import { api, FIREFOX, getCfg, isNl, clean } from './lib/shared.js';
import { NEWEST, newer } from './lib/links.js';
import { ads } from './lib/ads.js';
import { round, look as glance, badge, getWatches } from './lib/watch.js';
const now = () => api.runtime.getManifest().version;

api.action.onClicked.addListener(tab => {
  // Opening has to happen at once: the browser only allows it during the click itself.
  const own = async () => {
    const url = api.runtime.getURL(`ui/panel.html?win=${tab.windowId}`), l = await api.runtime.getContexts?.({ contextTypes: ['TAB'], documentUrls: [url] }).catch(() => []) ?? []; if (l.length) return api.windows.update(l[0].windowId, { focused: true });
    return api.windows.create({ url, type: 'popup', width: 460, height: 860 });
  };
  let open; if (FIREFOX) open = api.sidebarAction.open(); else if (api.sidePanel?.open) open = api.sidePanel.open({ windowId: tab.windowId }); else open = own();
  Promise.resolve(open).catch(own);
  api.storage.session.set({ go: { tab: tab.id, win: tab.windowId, at: Date.now() } });
});

// ---- New versions
async function news() { const { news: n } = await api.storage.local.get('news'); return n && newer(n.v, now()) ? n.v : ''; }
async function look(tell) {
  const r = await fetch(NEWEST, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('HTTP ' + r.status);
  const v = String((await r.json()).tag_name ?? '').replace(/^v/, ''); if (!/^\d{1,4}(\.\d{1,4}){1,3}$/.test(v)) throw new Error('version');
  const { news: old } = await api.storage.local.get('news'), is = newer(v, now()), told = old?.v === v && old.told; await api.storage.local.set({ news: { v, told: is && (told || tell) } });
  if (is && tell && !told) { const nl = isNl(await getCfg()); await api.notifications.create('version', { type: 'basic', iconUrl: api.runtime.getURL('icons/128.png'), title: nl ? `FairMark ${v} staat klaar` : `FairMark ${v} is ready`, message: nl ? 'Klik hier om bij te werken.' : 'Click here to update.' }); }
  return is ? v : '';
}
// ---- The price watch. There is only an alarm when there is something to watch.
let going; const watching = () => going ??= round().catch(() => {}).finally(() => { going = null; });
async function plan() { const need = (await getCfg()).watch && (await getWatches()).some(w => w.on && w.every), is = await api.alarms.get('watch'); if (need && !is) await api.alarms.create('watch', { delayInMinutes: 2, periodInMinutes: 30 }); if (!need && is) await api.alarms.clear('watch'); badge(); }
const blocks = x => { const c = clean(x); return JSON.stringify([c.ads, c.cookies, c.adSites]); };
api.storage.onChanged.addListener((c, area) => { if (area === 'local' && (c.watches || c.cfg)) plan(); if (area === 'local' && c.cfg && blocks(c.cfg.newValue) !== blocks(c.cfg.oldValue)) ads(); });
for (const e of ['onAdded', 'onRemoved']) api.permissions[e]?.addListener(() => ads());
api.alarms.onAlarm.addListener(async a => { if (a.name === 'watch') return watching(); if (a.name === 'news' && (await getCfg()).news) look(true).catch(() => {}); });
api.notifications.onClicked.addListener(id => { if (id.startsWith('watch:')) { api.notifications.clear(id); const u = id.slice(6); if (/^https:\/\/(www\.marktplaats\.nl|www\.2dehands\.be)\//.test(u)) api.tabs.create({ url: u }); return; } if (id !== 'version') return; api.notifications.clear(id); api.tabs.create({ url: api.runtime.getURL('ui/options.html#app') }); });
// A page that is read behind the window. If the window closes at that very moment, nobody is left to close the page, so that happens here.
async function behind(m, from) {
  if (!/^https:\/\/(tweakers\.net|www\.ebay\.(nl|be|de))\//.test(m.url)) return null;
  const tab = await api.tabs.create({ url: m.url, active: false, ...(m.win ? { windowId: m.win } : {}) }), key = 'hid' + tab.id; await api.storage.session.set({ [key]: Date.now() });
  const tidy = async () => { const l = from.documentId ? await api.runtime.getContexts?.({ documentIds: [from.documentId] }).catch(() => null) : null; if (!l || l.length) return true; await api.tabs.remove(tab.id).catch(() => {}); api.storage.session.remove(key); return false; };
  if (await tidy()) setTimeout(tidy, 3000); return tab.id;
}
api.runtime.onMessage.addListener((m, from, answer) => { if (from.id !== api.runtime.id) return; if (m?.type === 'behind' && !from.tab?.url?.startsWith('http')) { behind(m, from).then(answer, () => answer(null)); return true; } if (m?.type === 'ads') { ads().then(() => answer(true)); return true; } if (m?.type === 'news') { news().then(answer, () => answer('')); return true; } if (m?.type === 'glance') { glance(String(m.id), { quiet: true }).then(r => answer({ state: r?.state }), () => answer({ state: 'net' })); return true; } if (m?.type === 'look') { look(false).then(v => answer({ v }), () => answer({ fail: true })); return true; } });

api.runtime.onInstalled.addListener(async d => {
  plan(); ads();
  if (!await api.alarms.get('news')) api.alarms.create('news', { delayInMinutes: 5, periodInMinutes: 1440 });
  if (d.reason === 'install') api.tabs.create({ url: api.runtime.getURL('ui/options.html?welcome') });
  // Just updated with one click? The settings went away with the old version, so they open again and say that it worked.
  const { again } = await api.storage.local.get('again'); if (again) { await api.storage.local.remove('again'); if (again === now()) api.tabs.create({ url: api.runtime.getURL('ui/options.html?new#app') }); }
});
api.runtime.onStartup.addListener(async () => { plan(); ads(); if (!await api.alarms.get('news')) api.alarms.create('news', { delayInMinutes: 5, periodInMinutes: 1440 }); });
