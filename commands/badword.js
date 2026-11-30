const { card, err, ok } = require('../lib/ui');
// .badword add word1 word2   .badword del word   .badword list   .badword clear
module.exports = {
  name: 'badword', alias: ['badwords'], category: 'PROTECTION', group: true, admin: true,
  run: async ({ args, from, reply, settings, number, config }) => {
    const sub = (args[0] || '').toLowerCase();
    const g = settings.getGroup(number, from);
    let list = Array.isArray(g.badwords) ? [...g.badwords] : [];
    const words = args.slice(1).join(' ').split(/[,\s]+/).map(w => w.trim().toLowerCase()).filter(Boolean);
    if (sub === 'add') {
      if (!words.length) return reply(err(`Use: ${config.prefix}badword add word1 word2`));
      list = [...new Set([...list, ...words])].slice(0, 100);
      settings.setGroup(number, from, 'badwords', list);
      return reply(ok(`${words.length} word(s) added. Now ${list.length} banned. Turn it on with ${config.prefix}antibadword warn`));
    }
    if (sub === 'del' || sub === 'remove') {
      list = list.filter(w => !words.includes(w)); settings.setGroup(number, from, 'badwords', list);
      return reply(ok('Removed'));
    }
    if (sub === 'clear') { settings.setGroup(number, from, 'badwords', []); return reply(ok('Banned word list cleared')); }
    await reply(card('BANNED WORDS', [['Total', list.length], ['Mode', g.antibadword], ['Words', list.join(', ') || '-'], ['Edit', `${config.prefix}badword add | del | clear`]]));
  }
};
