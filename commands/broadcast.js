const { card, err } = require('../lib/ui');
const { getQuoted, quotedText } = require('../lib/utils');
const { copyTo, sleep } = require('../lib/forward');

// .broadcast <text>  (or reply to media) -> fresh message in every group
module.exports = {
  name: 'broadcast', alias: ['bc', 'bcgroups'], category: 'FORWARD', owner: true,
  run: async ({ sock, msg, text, reply, download }) => {
    const q = getQuoted(msg);
    const t = text || quotedText(msg);
    if (!q && !t) return reply(err('Type a message or reply to media'));
    const groups = Object.values(await sock.groupFetchAllParticipating());
    if (!groups.length) return reply(err('The bot is not in any group'));
    let ok = 0;
    for (const g of groups) {
      try {
        if (text || !q) await sock.sendMessage(g.id, { text: t });
        else await copyTo(sock, g.id, q, download);
        ok++;
      } catch {}
      await sleep(2000);
    }
    await reply(card('BROADCAST', [['Sent', `${ok}/${groups.length}`]]));
  }
};
