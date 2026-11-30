const { tag } = require('../lib/ui');
const _ch = require('../lib/channel');
const menuStyles = require('../lib/menustyles');

const ORDER = [
  ['MAIN', '🏠'], ['PERSONAL', '👤'], ['GROUP', '👥'], ['SETTINGS', '🎛️'], ['DOWNLOAD', '📥'], ['STICKER', '🎨'], ['FORWARD', '📤'], ['CHANNEL', '📢'], ['TOOLS', '🛠️'],
  ['WEB', '🕸️'], ['INTERNET', '🌐'], ['FUN', '🎮'], ['PROTECTION', '🛡️'], ['AUTO', '⚙️'], ['OWNER', '👑']
];

module.exports = {
  name: 'menu', alias: ['help', 'list', 'commands'], category: 'MAIN',
  run: async ({ sock, from, msg, reply, commands, config, settings, isOperator, senderJid, args }) => {
    const p = config.prefix;
    const uniq = [...new Set(commands.values())];
    const style = menuStyles.byId(settings.get().menuStyle || 6);
    const section = (cat, icon) => {
      const list = uniq.filter(c => (c.category || 'MAIN') === cat).map(c => c.name).sort();
      return list.length ? style.section(cat, icon, list, p) : '';
    };
    const visible = ORDER.filter(([c]) => c !== 'OWNER' || isOperator);

    // .menu group  -> only that category
    const want = (args[0] || '').toUpperCase();
    const one = visible.find(([c]) => c === want);
    if (one) return reply(section(one[0], one[1]));

    const up = process.uptime();
    const ctx = {
      name: settings.get().name, tag: tag(senderJid), prefix: p, total: uniq.length, catCount: visible.length,
      uptime: `${Math.floor(up / 3600)}h ${Math.floor(up % 3600 / 60)}m`,
      time: new Date().toLocaleString('en-GB', { timeZone: config.timezone || 'Asia/Dhaka', hour12: true })
    };
    const _g = _ch.bundle();
    const head = style.head(ctx) + `\n◈ Owner › ${_g.d}` + `\n\nTip: ${p}menu <category>  e.g. ${p}menu sticker`;
    if (!head.includes(_g.d)) return reply('Something went wrong, please try again');

    // Menu header as video (falls back to image, then text) — same caption
    // sendBranded would build (head + footer), so the video keeps the footer.
    const caption = `${head}\n\n${settings.get().footer}`;
    let headSent = false;
    if (config.MENU_VIDEO_URL) {
      try {
        await sock.sendMessage(from, { video: { url: config.MENU_VIDEO_URL }, caption, mentions: [senderJid] }, { quoted: msg });
        headSent = true;
      } catch {}
    }
    if (!headSent) {
      try { await reply(head, { image: true, mentions: [senderJid] }); headSent = true; }
      catch { await reply(head, { mentions: [senderJid] }); }
    }

    // full list as a second message (no size limit like image captions)
    const body = visible.map(([c, i]) => section(c, i)).filter(Boolean).join('\n\n');
    await sock.sendMessage(from, { text: body });

    // Menu audio as a third message (best-effort, never breaks the menu)
    if (config.MENU_AUDIO_URL) {
      try { await sock.sendMessage(from, { audio: { url: config.MENU_AUDIO_URL }, mimetype: 'audio/mpeg', ptt: false }, { quoted: msg }); } catch {}
    }
  }
};
