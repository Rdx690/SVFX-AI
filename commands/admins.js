const { card } = require('../lib/ui');
const { adminsOf } = require('../lib/group');
const { jidNum } = require('../lib/utils');
module.exports = {
  name: 'admins', category: 'GROUP', group: true,
  run: async ({ reply, meta }) => {
    const a = adminsOf(meta);
    await reply(card('ADMINS', [['Total', a.length], ...a.map(p => `${p.admin === 'superadmin' ? '👑' : '◦'} @${jidNum(p.id)}`)]), { mentions: a.map(p => p.id) });
  }
};
