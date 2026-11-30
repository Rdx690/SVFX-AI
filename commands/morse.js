const { card, err } = require('../lib/ui');
const M = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--', '/': '-..-.', '@': '.--.-.', '-': '-....-' };
const R = Object.fromEntries(Object.entries(M).map(([k, v]) => [v, k]));
module.exports = {
  name: 'morse', category: 'TOOLS',
  run: async ({ args, reply, config }) => {
    const mode = (args[0] || '').toLowerCase();
    const t = args.slice(1).join(' ');
    if (!['encode', 'decode', 'enc', 'dec'].includes(mode) || !t) return reply(err(`Use: ${config.prefix}morse encode hello  |  ${config.prefix}morse decode .... .. `));
    const out = mode.startsWith('enc') ? [...t.toLowerCase()].map(c => c === ' ' ? '/' : M[c] || '').filter(Boolean).join(' ') : t.trim().split(/\s*\/\s*|\s{3,}/).map(w => w.trim().split(/\s+/).map(c => R[c] || '?').join('')).join(' ');
    await reply(card('MORSE', [['Mode', mode.startsWith('enc') ? 'Encode' : 'Decode'], ['Result', out]]));
  }
};
