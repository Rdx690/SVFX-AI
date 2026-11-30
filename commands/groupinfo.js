const { card } = require('../lib/ui');
const { adminsOf } = require('../lib/group');
const { jidNum, fmtDate } = require('../lib/utils');
module.exports = {
  name: 'groupinfo', alias: ['ginfo'], category: 'GROUP', group: true,
  run: async ({ sock, from, reply, meta, config }) => {
    let url = null; try { url = await sock.profilePictureUrl(from, 'image'); } catch {}
    const owner = meta.owner || meta.ownerPn || '';
    const t = card('GROUP INFO', [
      ['Name', meta.subject], ['ID', from], ['Members', meta.participants.length], ['Admins', adminsOf(meta).length],
      ['Owner', owner ? '@' + jidNum(owner) : 'Unknown'], ['Created', meta.creation ? fmtDate(meta.creation, config.timezone) : 'Unknown'],
      ['Chat', meta.announce ? 'Admins only' : 'Everyone'], ...(meta.desc ? [['Desc', meta.desc.slice(0, 300)]] : [])
    ]);
    await reply(t, { image: url ? { url } : undefined, mentions: owner ? [owner] : [] });
  }
};
