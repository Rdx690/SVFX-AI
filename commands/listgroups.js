const { card } = require('../lib/ui');
module.exports = {
  name: 'listgroups', alias: ['groups', 'gl'], category: 'OWNER', owner: true,
  run: async ({ sock, reply }) => {
    const gs = Object.values(await sock.groupFetchAllParticipating()).sort((a, b) => a.subject.localeCompare(b.subject));
    const rows = gs.slice(0, 60).map((g, i) => `${i + 1}. ${g.subject} (${g.participants.length})`);
    if (gs.length > 60) rows.push(`... and ${gs.length - 60} more`);
    await reply(card('GROUPS', [['Total', gs.length], ...rows]));
  }
};
