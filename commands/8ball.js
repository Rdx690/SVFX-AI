const { card, err } = require('../lib/ui');
const A = ['It is certain.', 'Without a doubt.', 'Yes, definitely.', 'You may rely on it.', 'Most likely.', 'Outlook good.', 'Signs point to yes.', 'Reply hazy, try again.', 'Ask again later.', 'Better not tell you now.', "Don't count on it.", 'My reply is no.', 'Very doubtful.', 'Outlook not so good.'];
module.exports = {
  name: '8ball', alias: ['eightball'], category: 'FUN',
  run: async ({ text, reply }) => {
    if (!text) return reply(err('Ask a question. Example: .8ball Will I win?'));
    await reply(card('8 BALL', [['Question', text], ['Answer', '🎱 ' + A[Math.floor(Math.random() * A.length)]]]));
  }
};
