const { ok, err } = require('../lib/ui');
const ch = require('../lib/channel');
module.exports = {
  name: 'unfollow', category: 'CHANNEL', self: true,
  run: async ({ sock, text, reply }) => {
    if (!text) return reply(err('Provide a channel link or JID'));
    const jid = await ch.toTarget(sock, text).catch(e => ({ error: e.message }));
    if (jid.error) return reply(err(jid.error));
    const r = await ch.unfollow(sock, jid);
    await reply(r.ok ? ok('Channel unfollowed') : err('Could not unfollow: ' + r.error));
  }
};
