const { ok, err } = require('../lib/ui');
const { pickTargets } = require('../lib/utils');
module.exports = {
  name: 'block', category: 'OWNER', owner: true,
  run: async ({ sock, msg, args, from, isGroup, reply }) => {
    const t = pickTargets(msg, args);
    const jid = t[0] || (!isGroup ? from : null);
    if (!jid) return reply(err('Reply to a user or provide a number'));
    await sock.updateBlockStatus(jid, 'block');
    await reply(ok('Done: ' + jid.split('@')[0]));
  }
};
