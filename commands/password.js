const crypto = require('crypto');
const { card, err } = require('../lib/ui');
const SETS = ['abcdefghijkmnopqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '!@#$%^&*()-_=+?'];
module.exports = {
  name: 'password', alias: ['pass', 'genpass'], category: 'TOOLS',
  run: async ({ args, reply }) => {
    const n = args[0] ? parseInt(args[0], 10) : 16;
    if (!n || n < 8 || n > 64) return reply(err('Length must be between 8 and 64'));
    const all = SETS.join('');
    const chars = SETS.map(s => s[crypto.randomInt(s.length)]);                        // at least one of each kind
    while (chars.length < n) chars.push(all[crypto.randomInt(all.length)]);
    for (let i = chars.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
    await reply(card('PASSWORD', [['Length', n], ['Password', '`' + chars.join('') + '`'], ['Tip', 'Generate passwords in a private chat']]));
  }
};
