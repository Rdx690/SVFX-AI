const { ok, err } = require('../lib/ui');
const { quotedText } = require('../lib/utils');
module.exports = {
  name: 'setdesc', alias: ['gdesc'], category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, msg, text, from, reply }) => {
    const d = (text || quotedText(msg)).trim();
    if (!d) return reply(err('Provide a description or reply to a text'));
    if (d.length > 2048) return reply(err('Description cannot exceed 2048 characters'));
    await sock.groupUpdateDescription(from, d);
    await reply(ok('Group description updated'));
  }
};
