const { card, err } = require('../lib/ui');
// .percent 20 of 150   |   .percent 30 50 (30 is what % of 50)
module.exports = {
  name: 'percent', alias: ['percentage'], category: 'TOOLS',
  run: async ({ args, reply, config }) => {
    const a = parseFloat(args[0]);
    const of = args[1] === 'of';
    const b = parseFloat(of ? args[2] : args[1]);
    if (isNaN(a) || isNaN(b)) return reply(err(`Use: ${config.prefix}percent 20 of 150   or   ${config.prefix}percent 30 50`));
    if (of) await reply(card('PERCENT', [`${a}% of ${b} = ${(a / 100 * b).toLocaleString('en-US', { maximumFractionDigits: 2 })}`]));
    else await reply(card('PERCENT', [`${a} is ${(a / b * 100).toFixed(2)}% of ${b}`]));
  }
};
