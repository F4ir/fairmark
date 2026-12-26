// Makes the icons out of icon.svg, with the browser of this computer: node build/icons.mjs
import fs from 'node:fs'; import path from 'node:path'; import { edge, root } from '../test/edge.mjs';
const d = path.join(root, 'ext/icons'), svg = fs.readFileSync(path.join(d, 'icon.svg'), 'base64'), b = await edge({ ext: null }), t = await b.tab();
for (const n of [16, 32, 48, 128]) { const u = await t.js(`new Promise(y=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas'),k=${n}*4;c.width=c.height=k;const x=c.getContext('2d');x.drawImage(i,0,0,k,k);const o=document.createElement('canvas');o.width=o.height=${n};const y2=o.getContext('2d');y2.imageSmoothingQuality='high';y2.drawImage(c,0,0,${n},${n});y(o.toDataURL('image/png'))};i.src='data:image/svg+xml;base64,${svg}'})`); fs.writeFileSync(path.join(d, n + '.png'), Buffer.from(u.split(',')[1], 'base64')); }
await b.stop(); console.log('icons made');
