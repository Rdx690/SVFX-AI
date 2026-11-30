const crypto = require('crypto');
const { card, err, tag } = require('../lib/ui');
const { pickTargets, jidNum } = require('../lib/utils');
// .ship @a @b   (or reply + one mention)
module.exports = {
  name: 'ship', category: 'FUN',
  run: async ({ msg, args, reply, senderJid }) => {
    let t = pickTargets(msg, args);
    if (t.length === 1) t = [senderJid, t[0]];
    if (t.length < 2) return reply(err('Mention two people. Example: .ship @user1 @user2'));
    const key = [jidNum(t[0]), jidNum(t[1])].sort().join('-');
    const pct = crypto.createHash('md5').update(key).digest()[0] % 101;
    const bar = '█'.repeat(Math.round(pct / 10)) + '░'.repeat(10 - Math.round(pct / 10));
    await reply(card('SHIP', [`${tag(t[0])} ❤️ ${tag(t[1])}`, ['Match', `${pct}%`], bar]), { mentions: [t[0], t[1]] });
  }
};
