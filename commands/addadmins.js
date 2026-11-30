const { card, ok, err } = require('../lib/ui');
const { pickTargets, jidNum, normalizePhone } = require('../lib/utils');
// .addadmins 923001234567   (or reply / @mention)  -> that number can use every owner-only command, on any paired session
module.exports = {
  name: 'addadmins', alias: ['addadmin', 'botadmin'], category: 'OWNER', owner: true,
  run: async ({ msg, args, settings, reply, config }) => {
    let targets = pickTargets(msg, args);
    if (!targets.length) {
      const n = normalizePhone(args[0] || '');
      if (n.length >= 10) targets = [n + '@s.whatsapp.net'];
    }
    if (!targets.length) return reply(err(`Use: ${config.prefix}addadmins 923001234567  (or reply to / mention someone)`));
    const rows = [];
    for (const t of targets) {
      const n = jidNum(t);
      if (config.owners.includes(n)) { rows.push([`+${n}`, 'Already the main owner']); continue; }
      settings.addAdmin(n);
      rows.push([`+${n}`, '✅ Added as bot admin']);
    }
    await reply(card('ADD ADMIN', rows) + '\n\nThey can now use every owner-only command, from any chat.');
  }
};
