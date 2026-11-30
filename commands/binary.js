const { card, err } = require('../lib/ui');
module.exports = {
  name: 'binary', alias: ['bin'], category: 'TOOLS',
  run: async ({ args, reply, config }) => {
    const mode = (args[0] || '').toLowerCase();
    const t = args.slice(1).join(' ');
    if (!['encode', 'decode', 'enc', 'dec'].includes(mode) || !t) return reply(err(`Use: ${config.prefix}binary encode hello  |  ${config.prefix}binary decode 01101000 01101001`));
    let out;
    if (mode.startsWith('enc')) out = [...Buffer.from(t, 'utf8')].map(b => b.toString(2).padStart(8, '0')).join(' ');
    else { const bytes = t.replace(/[^01]/g, ''); if (bytes.length % 8) return reply(err('Binary must be in groups of 8 bits')); out = Buffer.from(bytes.match(/.{8}/g).map(b => parseInt(b, 2))).toString('utf8'); }
    await reply(card('BINARY', [['Mode', mode.startsWith('enc') ? 'Encode' : 'Decode'], ['Result', out]]));
  }
};
