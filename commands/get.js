const { card, err } = require('../lib/ui');
const { pickTargets } = require('../lib/utils');
const { getMeta } = require('../lib/group');

// .get          -> DP of the current chat / group
// .get (reply)  -> DP of the replied user
// .get @user / .get 92xxx
module.exports = {
  name: 'get', alias: ['dp', 'pp'], category: 'TOOLS',
  run: async ({ sock, msg, args, from, isGroup, reply }) => {
    const t = pickTargets(msg, args);
    const cands = t.length ? [t[0]] : (isGroup ? [from] : [from, msg.key.remoteJidAlt]);
    let url = null, used = cands[0];
    for (const j of cands.filter(Boolean)) {
      try { url = await sock.profilePictureUrl(j, 'image'); used = j; break; } catch {}
    }
    if (!url) return reply(err('No profile picture found (none set, or hidden by privacy settings)'));
    let label = used.endsWith('@g.us') ? 'Group' : 'User';
    let name = '+' + used.split('@')[0].split(':')[0];
    if (used.endsWith('@g.us')) { try { name = (await getMeta(sock, used)).subject; } catch { name = 'Group'; } }
    await reply(card('PROFILE PICTURE', [[label, name]]), { image: { url } });
  }
};
