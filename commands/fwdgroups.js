const { card, err } = require('../lib/ui');
const { getQuoted } = require('../lib/utils');
const { forwardTo, sleep } = require('../lib/forward');

// forward the replied message to every group the bot is in
module.exports = {
  name: 'fwdgroups', alias: ['fwdall', 'forwardgroups'], category: 'FORWARD', owner: true,
  run: async ({ sock, msg, reply, download, args }) => {
    const q = getQuoted(msg);
    if (!q) return reply(err('Reply to the message you want to forward to all groups'));
    const groups = Object.values(await sock.groupFetchAllParticipating());
    if (!groups.length) return reply(err('The bot is not in any group'));
    await reply(card('FORWARD', [['Groups', groups.length], ['Status', 'Sending... (2s delay between groups)']]));
    let ok = 0; const bad = [];
    for (const g of groups) {
      try { await forwardTo(sock, g.id, q, { copy: args.includes('-c'), download }); ok++; }
      catch { bad.push(g.subject); }
      await sleep(2000);
    }
    await reply(card('FORWARD DONE', [['Sent', `${ok}/${groups.length}`], ...(bad.length ? [['Failed', bad.slice(0, 10).join(', ')]] : [])]));
  }
};
