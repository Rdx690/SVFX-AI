const { card, err } = require('../lib/ui');
const LABEL = { last: 'Last seen', online: 'Online', profile: 'Profile photo', status: 'About', readreceipts: 'Read receipts', groupadd: 'Add to groups', calladd: 'Calls' };
module.exports = {
  name: 'privacy', alias: ['mysettings'], category: 'PERSONAL', self: true,
  run: async ({ sock, reply }) => {
    const p = await sock.fetchPrivacySettings(true).catch(e => ({ error: e.message }));
    if (!p || p.error) return reply(err('Could not read privacy settings: ' + (p?.error || 'unknown')));
    await reply(card('PRIVACY', Object.entries(LABEL).filter(([k]) => p[k] !== undefined).map(([k, l]) => [l, p[k]])));
  }
};
