export const REPO = 'https://github.com/F4ir/fairmark';
export const NEWEST = 'https://api.github.com/repos/F4ir/fairmark/releases/latest';
export const LATEST = REPO + '/releases/latest';
export const FILES = v => `${REPO}/releases/download/v${v}/`;
export const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 4; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; } return false; };
