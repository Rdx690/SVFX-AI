const { ok, err } = require('../lib/ui');
const UNITS = { h: 3600000, d: 86400000, w: 7 * 86400000, y: 365 * 86400000 };
// .mutechat 8h | 1w | 1y | off     (works in any chat)
module.exports = {
  name: 'mutechat', alias: ['mute2', 'silentchat'], category: 'PERSONAL', self: true,
  run: async ({ sock, from, args, reply, config }) => {
    const a = (args[0] || '').toLowerCase();
    try {
      if (a === 'off' || a === 'unmute') { await sock.chatModify({ mute: null }, from); return reply(ok('Chat unmuted')); }
      const m = a.match(/^(\d+)([hdwy])$/);
      if (!m) return reply(err(`Use: ${config.prefix}mutechat 8h | 2d | 1w | 1y | off`));
      await sock.chatModify({ mute: Date.now() + Number(m[1]) * UNITS[m[2]] }, from);
      await reply(ok(`Chat muted for ${a}`));
    } catch (e) { await reply(err('WhatsApp did not accept that yet (' + e.message + '). Try again in a minute.')); }
  }
};
