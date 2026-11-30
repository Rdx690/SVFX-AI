const { card, err } = require('../lib/ui');
const http = require('../lib/http');
// .currency 100 usd pkr
module.exports = {
  name: 'currency', alias: ['convert', 'cur'], category: 'INTERNET',
  run: async ({ args, reply, config }) => {
    const amount = parseFloat(args[0]);
    const from = (args[1] || '').toUpperCase(), to = (args[2] || '').toUpperCase();
    if (!amount || !/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) return reply(err(`Use: ${config.prefix}currency 100 usd pkr`));
    const d = await http.getJSON(`https://open.er-api.com/v6/latest/${from}`).catch(() => null);
    const rate = d?.rates?.[to];
    if (!rate) return reply(err('Unknown currency code or the rate service is down'));
    await reply(card('CURRENCY', [['Amount', `${amount} ${from}`], ['Result', `${(amount * rate).toLocaleString('en-US', { maximumFractionDigits: 2 })} ${to}`], ['Rate', `1 ${from} = ${rate} ${to}`]]));
  }
};
