const { card, err } = require('../lib/ui');
const http = require('../lib/http');
const decode = (s) => String(s).replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/&eacute;/g, 'é').replace(/&uuml;/g, 'ü').replace(/&ouml;/g, 'ö').replace(/&auml;/g, 'ä').replace(/&rsquo;/g, '’').replace(/&ldquo;|&rdquo;/g, '"');
module.exports = {
  name: 'trivia', alias: ['quiz'], category: 'INTERNET',
  run: async ({ reply }) => {
    const r = await http.getJSON('https://opentdb.com/api.php?amount=1&type=multiple').catch(() => null);
    const q = r?.results?.[0];
    if (!q) return reply(err('Could not fetch a trivia question right now'));
    const options = [...q.incorrect_answers.map(decode), decode(q.correct_answer)].sort(() => Math.random() - 0.5);
    await reply(card('TRIVIA', [['Category', q.category], ['Question', decode(q.question)], ...options.map((o, i) => `${String.fromCharCode(65 + i)}. ${o}`),
      ['Answer', decode(q.correct_answer)]]));
  }
};
