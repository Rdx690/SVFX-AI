const { card, err } = require('../lib/ui');
const { quotedText } = require('../lib/utils');
const F = {
  upper: s => s.toUpperCase(), lower: s => s.toLowerCase(),
  title: s => s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()),
  snake: s => s.trim().toLowerCase().replace(/[\s-]+/g, '_'),
  kebab: s => s.trim().toLowerCase().replace(/[\s_]+/g, '-'),
  camel: s => s.trim().toLowerCase().replace(/[\s_-]+(.)?/g, (_, c) => (c ? c.toUpperCase() : '')),
  alt: s => [...s].map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join('')
};
module.exports = {
  name: 'case', alias: ['textcase'], category: 'TOOLS',
  run: async ({ msg, args, reply, config }) => {
    const mode = (args[0] || '').toLowerCase();
    const t = args.slice(1).join(' ') || quotedText(msg);
    if (!F[mode] || !t) return reply(err(`Use: ${config.prefix}case ${Object.keys(F).join('|')} your text`));
    await reply(card('CASE', [['Mode', mode], ['Result', F[mode](t)]]));
  }
};
