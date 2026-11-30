const { card, err, ok } = require('../lib/ui');
// .autoreply add hello | Hi, how can I help?      .autoreply list     .autoreply del 2
// .autoreply on | off | clear     (private chats only, 20 second cooldown per chat)
module.exports = {
  name: 'autoreply', alias: ['ar'], category: 'PERSONAL', self: true,
  run: async ({ args, text, settings, number, reply, config }) => {
    const p = config.prefix;
    const sub = (args[0] || '').toLowerCase();
    const u = settings.getUser(number);
    const rules = Array.isArray(u.autoreplies) ? u.autoreplies : [];

    if (sub === 'on' || sub === 'off') { settings.setUser(number, 'autoreplyOn', sub === 'on'); return reply(card('AUTO REPLY', [['Status', sub === 'on' ? '✅ ON' : '❌ OFF'], ['Rules', rules.length]])); }
    if (sub === 'clear') { settings.setUser(number, 'autoreplies', []); return reply(ok('All auto-reply rules deleted')); }
    if (sub === 'list') return reply(card('AUTO REPLY', [['Status', u.autoreplyOn ? '✅ ON' : '❌ OFF'], ['Rules', rules.length], ...rules.map((r, i) => `${i + 1}. "${r.kw}" → ${String(r.reply).slice(0, 60)}`)]));
    if (sub === 'del') {
      const n = parseInt(args[1], 10);
      if (!n || n < 1 || n > rules.length) return reply(err(`Use: ${p}autoreply del <number>  (see ${p}autoreply list)`));
      rules.splice(n - 1, 1); settings.setUser(number, 'autoreplies', rules);
      return reply(ok('Rule deleted'));
    }
    if (sub === 'add') {
      const body = text.replace(/^add\s+/i, '');
      const bar = body.indexOf('|');
      const kw = bar > 0 ? body.slice(0, bar).trim() : '', rep = bar > 0 ? body.slice(bar + 1).trim() : '';
      if (!kw || !rep) return reply(err(`Use: ${p}autoreply add keyword | your reply`));
      if (rules.length >= 30) return reply(err('Maximum 30 rules'));
      rules.push({ kw: kw.slice(0, 60), reply: rep.slice(0, 800) });
      settings.setUser(number, 'autoreplies', rules);
      if (!u.autoreplyOn) settings.setUser(number, 'autoreplyOn', true);
      return reply(card('AUTO REPLY', [['Added', `"${kw}"`], ['Reply', rep.slice(0, 80)], ['Status', '✅ ON'], ['Rules', rules.length]]));
    }
    await reply(card('AUTO REPLY', [['Add', `${p}autoreply add hello | Hi there!`], ['List', `${p}autoreply list`], ['Delete', `${p}autoreply del 1`], ['Switch', `${p}autoreply on | off | clear`], ['Works in', 'private chats']]));
  }
};
