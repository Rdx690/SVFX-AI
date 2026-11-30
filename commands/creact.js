const { card, err } = require('../lib/ui');
const cr = require('../lib/chreact');

// .creact <channel post link> 😍 🔥 ❤️   -> EVERY paired number reacts to that channel post
module.exports = {
  name: 'creact', alias: ['channelreact', 'reactall'], category: 'CHANNEL', owner: true,
  run: async ({ sock, args, sessions, reply, config }) => {
    const t = cr.parseTarget(args);
    if (!t) return reply(err(`Send the link of a channel POST (open the post › share › copy link).\nExample:\n${config.prefix}creact https://whatsapp.com/channel/0029VaXXXX/123 😍 🔥 ❤️`));

    let ch;
    try { ch = await cr.resolveChannel(sock, t); } catch (e) { return reply(err(e.message)); }

    const asked = cr.extractEmojis(t.rest);
    const usedDefault = !asked.length;
    const ok = cr.allowedEmojis(usedDefault ? cr.DEFAULTS : asked, ch.mode);
    if (!ok.list.length) return reply(err(ok.note || 'None of those emojis are allowed on this channel'));

    const accounts = [...sessions.entries()].filter(([, s]) => s?.user);
    if (!accounts.length) return reply(err('No connected paired numbers'));
    await reply(card('CHANNEL REACT', [['Channel', ch.name], ['Post', t.serverId], ['Accounts', accounts.length], ['Emojis', ok.list.join(' ')], ['Status', '⏳ Reacting...']]));

    const results = await cr.reactAll(accounts, ch.jid, t.serverId, ok.list);
    const done = results.filter(r => r.ok);
    const bad = results.filter(r => !r.ok);
    const count = {};
    done.forEach(r => { count[r.emoji] = (count[r.emoji] || 0) + 1; });
    const rows = [['Channel', ch.name], ['Reacted', `${done.length}/${results.length} accounts`], ['Emojis', Object.entries(count).map(([e, n]) => `${e}×${n}`).join('  ') || '-']];
    if (done.some(r => r.followed)) rows.push(['Auto-followed', `${done.filter(r => r.followed).length} accounts`]);
    if (usedDefault) rows.push(['Note', 'No emoji given, default set used']);
    if (ok.note && ch.mode === 'BASIC') rows.push(['Note', ok.note]);
    bad.slice(0, 8).forEach(r => rows.push([`+${r.number}`, `❌ ${r.error}`]));
    if (bad.length > 8) rows.push(['More', `${bad.length - 8} more failed`]);
    await reply(card('CHANNEL REACT DONE', rows));
  }
};
