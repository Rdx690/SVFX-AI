const { card, err } = require('../lib/ui');
const { pickTargets, jidNum, normalizePhone } = require('../lib/utils');

// .seen 923001234567   (or reply / @mention)  -> a ONE-TIME check of their current online / last-seen status
// for continuous alerts (online, offline, DP, about changes) use .track instead
module.exports = {
  name: 'seen', alias: ['lastseen', 'online2'], category: 'TOOLS',
  run: async ({ sock, msg, args, isGroup, from, reply, config }) => {
    let t = pickTargets(msg, args);
    if (!t.length) { const n = normalizePhone(args[0] || ''); if (n.length >= 10) t = [n + '@s.whatsapp.net']; }
    if (!t.length) return reply(err(`Use: ${config.prefix}seen 923001234567  (or reply to / mention someone)`));
    let jid = t[0];
    const num = jidNum(jid);
    if (jid.endsWith('@s.whatsapp.net')) {
      const r = await sock.onWhatsApp(num).catch(() => null);
      const x = Array.isArray(r) ? r[0] : null;
      if (x && x.exists === false) return reply(err(`+${num} is not on WhatsApp`));
      if (x?.jid) jid = x.jid;
    }

    const result = await new Promise((resolve) => {
      let done = false;
      const handler = ({ id, presences }) => {
        const p = presences?.[id] || presences?.[jid];
        if (!p) return;
        done = true; sock.ev.off('presence.update', handler);
        resolve(p);
      };
      sock.ev.on('presence.update', handler);
      sock.presenceSubscribe(jid).catch(() => {});
      setTimeout(() => { if (!done) { sock.ev.off('presence.update', handler); resolve(null); } }, 6000);
    });

    if (!result) return reply(card('LAST SEEN', [['Number', '+' + num], ['Status', '🔒 Hidden by their privacy settings, or they are not on WhatsApp right now'],
      ['Tip', `Use ${config.prefix}track ${num} for continuous online/DP/about alerts`]]));

    const st = result.lastKnownPresence;
    const online = st === 'available' || st === 'composing' || st === 'recording';
    const rows = [['Number', '+' + num], ['Status', online ? '🟢 Online' : '⚫ Offline']];
    if (!online && result.lastSeen) rows.push(['Last seen', new Date(Number(result.lastSeen) * 1000).toLocaleString('en-GB', { timeZone: config.timezone || 'Asia/Karachi', hour12: true })]);
    else if (!online) rows.push(['Last seen', 'Hidden by their privacy settings']);
    await reply(card('LAST SEEN', rows));
  }
};
