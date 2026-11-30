const { card, err } = require('../lib/ui');
const { jidNum } = require('../lib/utils');
// .approve all   |   .approve 923xxxxxxxxx
module.exports = {
  name: 'approve', category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, from, args, reply, config }) => {
    const list = await sock.groupRequestParticipantsList(from);
    if (!list.length) return reply(err('No pending join requests'));
    let jids;
    if ((args[0] || '').toLowerCase() === 'all') jids = list.map(r => r.jid);
    else {
      const n = (args[0] || '').replace(/\D/g, '');
      if (!n) return reply(err('Use: ' + config.prefix + 'approve all  |  ' + config.prefix + 'approve 923xxxxxxxxx'));
      jids = list.filter(r => [r.jid, r.phone_number].filter(Boolean).map(jidNum).includes(n)).map(r => r.jid);
      if (!jids.length) return reply(err('That number has no pending request'));
    }
    const res = await sock.groupRequestParticipantsUpdate(from, jids, 'approve');
    const done = (res || []).filter(r => !r.error || r.error === '200').length || jids.length;
    await reply(card('APPROVE', [['Processed', done]]));
  }
};
