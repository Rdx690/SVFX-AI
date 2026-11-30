const { card, err } = require('../lib/ui');
module.exports = {
  name: 'repeat', alias: ['spam2'], category: 'FUN',
  run: async ({ args, reply, config }) => {
    const n = parseInt(args[0], 10);
    const t = args.slice(1).join(' ');
    if (!n || n < 1 || n > 20 || !t) return reply(err(`Use: ${config.prefix}repeat 5 hello   (max 20 times)`));
    await reply(card('REPEAT', [Array(n).fill(t).join('\n')]));
  }
};
