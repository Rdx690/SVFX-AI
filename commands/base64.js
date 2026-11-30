const { card, err } = require('../lib/ui');
module.exports = {
  name: 'base64', alias: ['b64'], category: 'TOOLS',
  run: async ({ args, reply, config }) => {
    const mode = (args[0] || '').toLowerCase();
    const data = args.slice(1).join(' ');
    if (!['encode', 'decode', 'enc', 'dec'].includes(mode) || !data) return reply(err(`Use: ${config.prefix}base64 encode|decode <text>`));
    const out = mode.startsWith('enc') ? Buffer.from(data, 'utf8').toString('base64') : Buffer.from(data, 'base64').toString('utf8');
    await reply(card('BASE64', [['Mode', mode.startsWith('enc') ? 'Encode' : 'Decode'], ['Result', out]]));
  }
};
