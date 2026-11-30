const { ok, err } = require('../lib/ui');
const MAP = { off: 0, '24h': 86400, '7d': 604800, '90d': 7776000 };
// .dmtimer 24h | 7d | 90d | off   -> disappearing messages for THIS private chat
module.exports = {
  name: 'dmtimer', alias: ['chattimer'], category: 'PERSONAL', self: true, dm: true,
  run: async ({ sock, from, args, reply, config }) => {
    const v = (args[0] || '').toLowerCase();
    if (!(v in MAP)) return reply(err(`Use: ${config.prefix}dmtimer 24h | 7d | 90d | off`));
    await sock.sendMessage(from, { disappearingMessagesInChat: MAP[v] });
    await reply(ok(v === 'off' ? 'Disappearing messages turned off for this chat' : `This chat now uses disappearing messages (${v})`));
  }
};
