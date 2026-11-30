const { ok, err } = require('../lib/ui');
const MAP = { off: 0, '24h': 86400, '7d': 604800, '90d': 7776000 };
// default disappearing-messages timer for all NEW private chats
module.exports = {
  name: 'defaulttimer', alias: ['defaultdisappear'], category: 'PERSONAL', self: true,
  run: async ({ sock, args, reply, config }) => {
    const v = (args[0] || '').toLowerCase();
    if (!(v in MAP)) return reply(err(`Use: ${config.prefix}defaulttimer 24h | 7d | 90d | off`));
    try { await sock.updateDefaultDisappearingMode(MAP[v]); await reply(ok(v === 'off' ? 'Default timer turned off' : `New chats will use ${v} disappearing messages`)); }
    catch (e) { await reply(err('WhatsApp rejected that: ' + e.message)); }
  }
};
