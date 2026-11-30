const { card } = require('../lib/ui');
const { adminsOf } = require('../lib/group');
const { jidNum } = require('../lib/utils');
module.exports = {
  name: 'tagadmins', alias: ['admintag'], category: 'GROUP', group: true,
  run: async ({ text, reply, meta }) => {
    const a = adminsOf(meta).map(p => p.id);
    await reply(card('TAG ADMINS', [text ? `📢 ${text}` : '📢 Admins, you are needed here', ...a.map(j => `◦ @${jidNum(j)}`)]), { mentions: a });
  }
};
