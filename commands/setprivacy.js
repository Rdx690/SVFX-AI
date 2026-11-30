const { card, err, ok } = require('../lib/ui');
// .setprivacy lastseen contacts | online match | dp contacts | about all | receipts none | groupadd contacts
const MAP = {
  lastseen: { fn: 'updateLastSeenPrivacy', values: ['all', 'contacts', 'contact_blacklist', 'none'] },
  online: { fn: 'updateOnlinePrivacy', values: ['all', 'match_last_seen'] },
  dp: { fn: 'updateProfilePicturePrivacy', values: ['all', 'contacts', 'contact_blacklist', 'none'] },
  about: { fn: 'updateStatusPrivacy', values: ['all', 'contacts', 'contact_blacklist', 'none'] },
  receipts: { fn: 'updateReadReceiptsPrivacy', values: ['all', 'none'] },
  groupadd: { fn: 'updateGroupsAddPrivacy', values: ['all', 'contacts', 'contact_blacklist'] }
};
const ALIAS = { last: 'lastseen', profile: 'dp', photo: 'dp', status: 'about', readreceipts: 'receipts', groups: 'groupadd' };
module.exports = {
  name: 'setprivacy', category: 'PERSONAL', self: true,
  run: async ({ sock, args, reply, config }) => {
    let k = (args[0] || '').toLowerCase(); k = ALIAS[k] || k;
    let v = (args[1] || '').toLowerCase();
    if (v === 'match') v = 'match_last_seen';
    if (v === 'everyone') v = 'all'; if (v === 'nobody') v = 'none'; if (v === 'except') v = 'contact_blacklist';
    const m = MAP[k];
    if (!m || !m.values.includes(v)) {
      return reply(card('SET PRIVACY', [['Use', `${config.prefix}setprivacy <what> <who>`], ...Object.entries(MAP).map(([n, x]) => [n, x.values.join(' | ')])]));
    }
    try { await sock[m.fn](v); await reply(ok(`${k} privacy set to ${v}`)); }
    catch (e) { await reply(err('WhatsApp rejected that: ' + e.message)); }
  }
};
