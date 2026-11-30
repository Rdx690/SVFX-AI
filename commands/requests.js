const { card } = require('../lib/ui');
const { jidNum } = require('../lib/utils');
module.exports = {
  name: 'requests', alias: ['joinrequests'], category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, from, reply }) => {
    const list = await sock.groupRequestParticipantsList(from);
    await reply(card('JOIN REQUESTS', [['Pending', list.length], ...list.slice(0, 40).map(r => `◦ +${jidNum(r.phone_number || r.jid)}`)]));
  }
};
