const { card, err } = require('../lib/ui');
module.exports = {
  name: 'zakat', category: 'TOOLS',
  run: async ({ text, reply, config }) => {
    const n = parseFloat(text.replace(/,/g, ''));
    if (!n || n <= 0) return reply(err(`Use: ${config.prefix}zakat 100000`));
    await reply(card('ZAKAT (2.5%)', [['Amount', n.toLocaleString('en-US')], ['Zakat due', (n * 0.025).toLocaleString('en-US', { maximumFractionDigits: 2 })], ['Note', 'Only due if your wealth is above the Nisab threshold for a full lunar year']]));
  }
};
