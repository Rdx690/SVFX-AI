const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'advice', category: 'INTERNET',
  run: async ({ reply }) => {
    const t = await http.getText('https://api.adviceslip.com/advice').catch(() => '');
    let a = ''; try { a = JSON.parse(t)?.slip?.advice; } catch {}
    if (!a) return reply(err('Could not fetch advice right now'));
    await reply(card('ADVICE', [a]));
  }
};
