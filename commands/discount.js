const { card, err } = require('../lib/ui');
// .discount 2000 25   (price, % off)
module.exports = {
  name: 'discount', category: 'TOOLS',
  run: async ({ args, reply, config }) => {
    const price = parseFloat(args[0]), pct = parseFloat(args[1]);
    if (!price || isNaN(pct) || pct < 0 || pct > 100) return reply(err(`Use: ${config.prefix}discount 2000 25   (price, % off)`));
    const saved = price * pct / 100;
    await reply(card('DISCOUNT', [['Original', price.toLocaleString('en-US')], ['Off', `${pct}% (${saved.toLocaleString('en-US', { maximumFractionDigits: 2 })})`], ['Final price', (price - saved).toLocaleString('en-US', { maximumFractionDigits: 2 })]]));
  }
};
