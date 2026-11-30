const { ok, err } = require('../lib/ui');
const { quotedText } = require('../lib/utils');
module.exports = {
  name: 'cname', alias: ['setname2', 'gname'], category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, msg, text, from, reply }) => {
    const n = (text || quotedText(msg)).trim();
    if (!n) return reply(err('Provide the new group name'));
    if (n.length > 100) return reply(err('Name cannot exceed 100 characters'));
    await sock.groupUpdateSubject(from, n);
    await reply(ok(`Group name set: *${n}*`));
  }
};
