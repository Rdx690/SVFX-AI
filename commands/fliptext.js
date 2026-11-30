const { card, err } = require('../lib/ui');
const { quotedText } = require('../lib/utils');
const MAP = { a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z', '.': '˙', ',': "'", "'": ',', '?': '¿', '!': '¡', '(': ')', ')': '(', '_': '‾' };
module.exports = {
  name: 'fliptext', alias: ['upsidedown'], category: 'FUN',
  run: async ({ msg, text, reply, config }) => {
    const t = text || quotedText(msg);
    if (!t) return reply(err(`Use: ${config.prefix}fliptext Hello World`));
    const out = [...t.toLowerCase()].reverse().map(c => MAP[c] || c).join('');
    await reply(card('FLIP TEXT', [out]));
  }
};
