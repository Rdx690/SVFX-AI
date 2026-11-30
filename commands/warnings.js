const { card } = require('../lib/ui');
const { pickTargets, jidNum } = require('../lib/utils');
const { findMember } = require('../lib/group');
const warns = require('../lib/warns');
module.exports = {
  name: 'warnings', alias: ['warns', 'warnlist'], category: 'GROUP', group: true,
  run: async ({ msg, args, from, reply, meta, settings, number }) => {
    const limit = settings.getGroup(number, from).warnLimit || 3;
    const t = pickTargets(msg, args);
    if (t.length) {
      const m = findMember(meta, t[0]); const who = jidNum(m ? m.id : t[0]);
      return reply(card('WARNINGS', [['Member', '@' + who], ['Warnings', `${warns.get(number, from, who)}/${limit}`]]), { mentions: [m ? m.id : t[0]] });
    }
    const list = warns.list(number, from).filter(([, n]) => n > 0);
    const jids = list.map(([u]) => (findMember(meta, u) || {}).id).filter(Boolean);
    await reply(card('WARNINGS', [['Limit', limit], ['Warned members', list.length], ...list.slice(0, 15).map(([u, n]) => `@${u} — ${n}/${limit}`)]), { mentions: jids });
  }
};
