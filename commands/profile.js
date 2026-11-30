const { card } = require('../lib/ui');
const { jidNum } = require('../lib/utils');
module.exports = {
  name: 'profile', alias: ['me'], category: 'MAIN',
  run: async ({ sock, reply, senderJid, msg, isOwner, isSelf }) => {
    const jid = senderJid;
    let url = null, about = null;
    try { url = await sock.profilePictureUrl(jid, 'image'); } catch {}
    try { const r = await sock.fetchStatus(jid); const st = Array.isArray(r) ? r[0]?.status : r?.status; about = typeof st === 'string' ? st : st?.status; } catch {}
    await reply(card('PROFILE', [['Name', msg.pushName || 'Unknown'], ['Number', '+' + jidNum(jid)], ['About', about || 'Hidden / empty'], ['Role', isOwner ? 'Owner' : isSelf ? 'Bot account' : 'User']]), { image: url ? { url } : undefined });
  }
};
