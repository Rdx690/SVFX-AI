const { card } = require('../lib/ui');
const { jidNum } = require('../lib/utils');
module.exports = {
  name: 'tagall', alias: ['everyone'], category: 'GROUP', group: true, admin: true,
  run: async ({ text, reply, meta }) => {
    const ids = meta.participants.map(p => p.id);
    const rows = [text ? `📢 ${text}` : '📢 Attention everyone', ...ids.map(j => `◦ @${jidNum(j)}`)];
    await reply(card('TAG ALL', rows), { mentions: ids });
  }
};
