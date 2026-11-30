const { card, err } = require('../lib/ui');
const { quotedText } = require('../lib/utils');
module.exports = {
  name: 'mock', alias: ['spongebob', 'mockcase'], category: 'FUN',
  run: async ({ msg, text, reply, config }) => {
    const t = text || quotedText(msg);
    if (!t) return reply(err(`Use: ${config.prefix}mock stop copying me`));
    let up = Math.random() < 0.5;
    const out = [...t].map(c => { if (!/[a-z]/i.test(c)) return c; up = !up; return up ? c.toUpperCase() : c.toLowerCase(); }).join('');
    await reply(card('MOCK', [out]));
  }
};
