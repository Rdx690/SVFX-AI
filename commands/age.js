const { card, err } = require('../lib/ui');
// .age 2000-05-20
module.exports = {
  name: 'age', category: 'TOOLS',
  run: async ({ text, reply, config }) => {
    const d = new Date(text.trim());
    if (!text.trim() || isNaN(d) || d > new Date()) return reply(err(`Use: ${config.prefix}age 2000-05-20   (YYYY-MM-DD)`));
    const now = new Date();
    let y = now.getFullYear() - d.getFullYear(), m = now.getMonth() - d.getMonth(), day = now.getDate() - d.getDate();
    if (day < 0) { m--; day += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    const days = Math.floor((now - d) / 86400000);
    await reply(card('AGE', [['Born', text.trim()], ['Age', `${y} years, ${m} months, ${day} days`], ['Total days', days.toLocaleString('en-US')], ['Next birthday', `${(y + 1)}th`]]));
  }
};
