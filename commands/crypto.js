const { card, err } = require('../lib/ui');
const http = require('../lib/http');
const IDS = { btc: 'bitcoin', eth: 'ethereum', usdt: 'tether', bnb: 'binancecoin', sol: 'solana', xrp: 'ripple', doge: 'dogecoin', ada: 'cardano', trx: 'tron', ltc: 'litecoin', dot: 'polkadot', matic: 'matic-network', ton: 'the-open-network', shib: 'shiba-inu' };
module.exports = {
  name: 'crypto', alias: ['coin', 'price'], category: 'INTERNET',
  run: async ({ text, reply, config }) => {
    const q = text.trim().toLowerCase();
    if (!q) return reply(err(`Use: ${config.prefix}crypto btc`));
    const id = IDS[q] || q;
    const d = await http.getJSON(`https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(id)}&vs_currencies=usd,pkr&include_24hr_change=true`).catch(() => null);
    const c = d?.[id];
    if (!c) return reply(err('Coin not found. Try its full name, e.g. bitcoin'));
    const ch = c.usd_24h_change;
    await reply(card('CRYPTO', [['Coin', id], ['USD', '$' + c.usd.toLocaleString('en-US')], ['PKR', 'Rs ' + (c.pkr || 0).toLocaleString('en-US')], ['24h', ch == null ? '-' : `${ch >= 0 ? '📈 +' : '📉 '}${ch.toFixed(2)}%`]]));
  }
};
