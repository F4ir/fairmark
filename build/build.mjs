// Builds FairMark: node build/build.mjs [--zip] [--to <folder>]. There is nothing to install for it.
// out/fairmark is for Edge, Chrome and Brave, out/fairmark-firefox for Firefox. --zip also makes the files of a release.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { sign } from './sign.mjs';
const root = path.resolve(import.meta.dirname, '..'), arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; }, out = path.resolve(arg('--to') ?? path.join(root, 'out')), src = path.join(root, 'ext');
const files = (d, r = '') => fs.readdirSync(path.join(d, r), { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(d, r + e.name + '/') : [r + e.name]).sort();
const main = JSON.parse(fs.readFileSync(path.join(src, 'manifest.json'), 'utf8')), v = main.version;
function make(name, change) {
  const to = path.join(out, name), m = structuredClone(main); change(m); const list = files(src).filter(f => f !== 'data/files.json');
  for (const f of list) { const b = path.join(to, f), data = f === 'manifest.json' ? Buffer.from(JSON.stringify(m, null, 2) + '\n') : fs.readFileSync(path.join(src, f)); if (fs.existsSync(b) && fs.readFileSync(b).equals(data)) continue; fs.mkdirSync(path.dirname(b), { recursive: true }); fs.writeFileSync(b, data); }
  fs.writeFileSync(path.join(to, 'data/files.json'), JSON.stringify([...list, 'data/files.json'].sort())); const mine = new Set([...list, 'data/files.json']); for (const f of files(to)) if (!mine.has(f) && !f.startsWith('_metadata/')) fs.rmSync(path.join(to, f)); return to;
}
const made = [['FairMark', make('fairmark', () => {})], ['FairMark-Firefox', make('fairmark-firefox', m => {
  delete m.side_panel; delete m.minimum_chrome_version; m.permissions = m.permissions.filter(p => p !== 'sidePanel'); m.background = { scripts: ['bg.js'], type: 'module' };
  m.sidebar_action = { default_panel: 'ui/panel.html', default_title: 'FairMark', default_icon: 'icons/32.png', open_at_install: false }; m.browser_specific_settings = { gecko: { id: 'fairmark@f4ir', strict_min_version: '142.0', data_collection_permissions: { required: ['none'] } } };
})]];
if (process.argv.includes('--zip')) for (const [name, dir] of made) {
  const tmp = fs.mkdtempSync(path.join(out, '.zip-')), z = path.join(out, name + '.zip'); try {
    // Chromium gets a folder in the zip, to unpack and point at. Firefox wants the files themselves on top.
    const inner = name === 'FairMark' ? path.join(tmp, name) : tmp; for (const f of files(dir).filter(f => !f.startsWith('_metadata/'))) { fs.mkdirSync(path.dirname(path.join(inner, f)), { recursive: true }); fs.copyFileSync(path.join(dir, f), path.join(inner, f)); }
    fs.rmSync(z, { force: true }); const what = fs.readdirSync(tmp); if (process.platform === 'win32') execFileSync(path.join(process.env.SystemRoot, 'System32/tar.exe'), ['-a', '-c', '-f', z, ...what], { cwd: tmp }); else execFileSync('zip', ['-qr', z, ...what], { cwd: tmp });
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); } if (name === 'FairMark') console.log(sign(z, v) ? 'signed' : 'no key, not signed');
}
console.log(`FairMark ${v}:`, made.map(x => x[1]).join(', '));
