const fs = require('fs');
const os = require('os');
const path = require('path');
const { card, err } = require('../lib/ui');
const { runFfmpeg } = require('../lib/sticker');
const NAMES = { red: '#ff0000', green: '#008000', blue: '#0000ff', black: '#000000', white: '#ffffff', yellow: '#ffff00', orange: '#ffa500', purple: '#800080', pink: '#ffc0cb', gray: '#808080', brown: '#a52a2a', cyan: '#00ffff', magenta: '#ff00ff', gold: '#ffd700', teal: '#008080', navy: '#000080' };
function parse(s) {
  s = s.trim().toLowerCase();
  if (NAMES[s]) s = NAMES[s];
  let m = s.match(/^#?([0-9a-f]{6})$/); if (m) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
  m = s.match(/^#?([0-9a-f]{3})$/); if (m) return [...m[1]].map(c => parseInt(c + c, 16));
  m = s.match(/^rgb\(?\s*(\d{1,3})[ ,]+(\d{1,3})[ ,]+(\d{1,3})\s*\)?$/); if (m && [1, 2, 3].every(i => +m[i] <= 255)) return [+m[1], +m[2], +m[3]];
  return null;
}
function hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return `${Math.round(h)}°, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%`;
}
module.exports = {
  name: 'color', alias: ['colour', 'hex'], category: 'TOOLS',
  run: async ({ sock, msg, from, text, reply, config }) => {
    const rgb = parse(text || '');
    if (!rgb) return reply(err(`Use: ${config.prefix}color #ff8800  |  ${config.prefix}color red  |  ${config.prefix}color rgb(255,136,0)`));
    const hex = '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('');
    const cap = card('COLOR', [['HEX', hex.toUpperCase()], ['RGB', rgb.join(', ')], ['HSL', hsl(rgb)]]);
    const out = path.join(os.tmpdir(), `gx_color_${Date.now()}.png`);
    try {
      await runFfmpeg(['-f', 'lavfi', '-i', `color=c=0x${hex.slice(1)}:s=300x300`, '-frames:v', '1', out]);
      const img = fs.readFileSync(out);
      await sock.sendMessage(from, { image: img, caption: cap }, { quoted: msg });
    } catch { await reply(cap); }
    finally { try { fs.unlinkSync(out); } catch {} }
  }
};
