// Builds the page out of pieces. Text always goes in as text, so nothing from an ad can become part of the page.
const NS = 'http://www.w3.org/2000/svg';
export function h(sel, ...kids) {
  const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const k of kids.flat(3)) { if (k == null || k === false || k === '') continue; if (typeof k === 'object' && !k.nodeType) for (const [a, v] of Object.entries(k)) { if (a.startsWith('on')) e.addEventListener(a.slice(2), v); else if (a in e && a !== 'list' && a !== 'style') e[a] = v; else if (v != null && v !== false) e.setAttribute(a, v === true ? '' : v); } else e.append(k); } return e;
}
export const s = (tag, attrs, ...kids) => { const e = document.createElementNS(NS, tag); for (const a in attrs) e.setAttribute(a, attrs[a]); e.append(...kids.filter(Boolean)); return e; };
const P = {
  shield: 'M12 3l7.5 3v5.5c0 4.7-3.2 8-7.5 9.5-4.3-1.5-7.5-4.8-7.5-9.5V6zM8.5 12l2.5 2.5 4.5-5', noShield: 'M12 3l7.5 3v5.5c0 4.7-3.2 8-7.5 9.5-4.3-1.5-7.5-4.8-7.5-9.5V6zM4 3l16 18',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', plus: 'M12 5v14M5 12h14', pen: 'M4 20h4L19 9l-4-4L4 16z',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 13a7.6 7.6 0 0 0 0-2l2-1.5-2-3.4-2.3 1a7.6 7.6 0 0 0-1.7-1L15 3.5h-4l-.4 2.6a7.6 7.6 0 0 0-1.7 1l-2.3-1-2 3.4 2 1.5a7.6 7.6 0 0 0 0 2l-2 1.5 2 3.4 2.3-1a7.6 7.6 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7.6 7.6 0 0 0 1.7-1l2.3 1 2-3.4z',
  mark: 'M6 3h12v18l-6-4.5L6 21z', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', out: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', look: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4', warn: 'M12 4L2.5 20h19zM12 10v4.5M12 17.5v.01', ok: 'M4 12.5l5 5L20 6.5', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.5-6 8-6s8 2 8 6', copy: 'M8 8h12v12H8zM16 8V4H4v12h4', x: 'M6 6l12 12M18 6L6 18', turn: 'M20 11a8 8 0 1 0-2.3 6.5M20 5v6h-6', chat: 'M4 5h16v11H9l-5 4z', down: 'M6 9l6 6 6-6', pin: 'M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5v.01', disk: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6', gem: 'M12 3l9 9-9 9-9-9z',
};
export const icon = n => s('svg', { class: 'i', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: P[n] }));
export const logo = () => h('img.logo', { src: '/icons/icon.svg', alt: '' });
export const put = (el, ...kids) => { el.replaceChildren(...kids.flat(3).filter(Boolean)); return el; };
