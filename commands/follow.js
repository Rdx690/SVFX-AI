const { ok, err } = require('../lib/ui');
const ch = require('../lib/channel');
// .follow <channel link | jid>  -> your paired number follows that channel
module.exports = {
  name: 'follow', alias: ['followchannel'], category: 'CHANNEL', self: true,
  run: async ({ sock, text, reply, config }) => {
    const jid = text ? await ch.toTarget(sock, text).catch(e => ({ error: e.message })) : ch.bundle().j[0];
    if (jid?.error) return reply(err(jid.error));
    if (!jid) return reply(err('Provide a channel link or JID'));
    const r = await ch.follow(sock, jid);
    await reply(r.ok ? ok(r.already ? 'Already following this channel' : 'Channel followed') : err('Could not follow: ' + r.error));
  }
};
