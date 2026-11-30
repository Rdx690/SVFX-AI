const { card, err } = require('../lib/ui');
const cr = require('../lib/chreact');

// .chreact <channel post link> 🔥   -> only YOUR paired number reacts
module.exports = {
  name: 'chreact', alias: ['myreactch', 'react2'], category: 'CHANNEL', self: true,
  run: async ({ sock, number, args, reply, config }) => {
    const t = cr.parseTarget(args);
    if (!t) return reply(err(`Use: ${config.prefix}chreact https://whatsapp.com/channel/0029VaXXXX/123 🔥`));
    let ch;
    try { ch = await cr.resolveChannel(sock, t); } catch (e) { return reply(err(e.message)); }
    const asked = cr.extractEmojis(t.rest);
    const ok = cr.allowedEmojis(asked.length ? asked : [cr.DEFAULTS[0]], ch.mode);
    if (!ok.list.length) return reply(err(ok.note || 'That emoji is not allowed on this channel'));
    const emoji = ok.list[Math.floor(Math.random() * ok.list.length)];
    const r = await cr.reactOnce(sock, ch.jid, t.serverId, emoji);
    await reply(r.ok ? card('CHANNEL REACT', [['Channel', ch.name], ['Reaction', emoji], ['Status', '✅ Done' + (r.followed ? ' (followed the channel first)' : '')]]) : err('Could not react: ' + r.error));
  }
};
