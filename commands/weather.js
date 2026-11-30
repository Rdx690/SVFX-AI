const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'weather', alias: ['w', 'temp'], category: 'INTERNET',
  run: async ({ text, reply, config }) => {
    if (!text) return reply(err(`Use: ${config.prefix}weather Dhaka`));
    const d = await http.getJSON(`https://wttr.in/${encodeURIComponent(text)}?format=j1`).catch(() => null);
    const c = d?.current_condition?.[0];
    if (!c) return reply(err('Weather not found for that place'));
    const a = d.nearest_area?.[0];
    const place = [a?.areaName?.[0]?.value, a?.country?.[0]?.value].filter(Boolean).join(', ') || text;
    await reply(card('WEATHER', [['Place', place], ['Sky', c.weatherDesc?.[0]?.value || '-'], ['Temp', `${c.temp_C}°C (feels ${c.FeelsLikeC}°C)`],
      ['Humidity', `${c.humidity}%`], ['Wind', `${c.windspeedKmph} km/h`], ['Pressure', `${c.pressure} hPa`], ['Visibility', `${c.visibility} km`], ['UV index', c.uvIndex]]));
  }
};
