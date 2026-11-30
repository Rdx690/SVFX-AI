const { card, err } = require('../lib/ui');
const { pickTargets, jidNum, normalizePhone } = require('../lib/utils');
// .deladmins 923001234567   (or reply / @mention / "all")
module.exports = {
  name: 'deladmins', alias: ['deladmin', 'rmadmin'], category: 'OWNER', owner: true,
  run: async ({ msg, args, settings, reply, config }) => {
    if ((args[0] || '').toLowerCase() === 'all') {
      const list = settings.listAdmins();
      list.forEach(n => settings.delAdmin(n));
      return reply(card('REMOVE ADMIN', [['Removed', list.length]]));
    }
    let targets = pickTargets(msg, args);
    if (!targets.length) {
      const n = normalizePhone(args[0] || '');
      if (n.length >= 10) targets = [n + '@s.whatsapp.net'];
    }
    if (!targets.length) return reply(err(`Use: ${config.prefix}deladmins 923001234567  |  ${config.prefix}deladmins all`));
    const rows = targets.map(t => { const n = jidNum(t); settings.delAdmin(n); return [`+${n}`, '✅ Removed']; });
    await reply(card('REMOVE ADMIN', rows));
  }
};
