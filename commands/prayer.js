const { card, err } = require('../lib/ui');
const http = require('../lib/http');
// .prayer Dhaka   |   .prayer Chittagong,Bangladesh
module.exports = {
  name: 'prayer', alias: ['namaz', 'salah'], category: 'INTERNET',
  run: async ({ text, reply, config }) => {
    if (!text) return reply(err(`Use: ${config.prefix}prayer Dhaka   or   ${config.prefix}prayer Chittagong,Bangladesh`));
    const [city, country] = text.split(',').map(s => s.trim());
    const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country || 'Pakistan')}&method=1`;
    const r = await http.getJSON(url).catch(() => null);
    const t = r?.data?.timings;
    if (!t) return reply(err('City not found. Try "City,Country"'));
    const d = r.data.date?.readable;
    await reply(card('PRAYER TIMES', [['Place', `${city}, ${country || 'Pakistan'}`], ['Date', d || '-'],
      ['Fajr', t.Fajr], ['Sunrise', t.Sunrise], ['Dhuhr', t.Dhuhr], ['Asr', t.Asr], ['Maghrib', t.Maghrib], ['Isha', t.Isha]]));
  }
};
