const { card, err } = require('../lib/ui');
const { quotedText } = require('../lib/utils');
module.exports = {
  name: 'wordcount', alias: ['count', 'wc'], category: 'TOOLS',
  run: async ({ msg, text, reply }) => {
    const t = text || quotedText(msg);
    if (!t) return reply(err('Type some text or reply to a message'));
    const words = t.trim().split(/\s+/).filter(Boolean).length;
    await reply(card('WORD COUNT', [['Characters', t.length], ['Without spaces', t.replace(/\s/g, '').length], ['Words', words], ['Lines', t.split('\n').length], ['Sentences', (t.match(/[.!?]+(\s|$)/g) || []).length || 1], ['Reading time', Math.max(1, Math.round(words / 200 * 60)) + ' sec']]));
  }
};
