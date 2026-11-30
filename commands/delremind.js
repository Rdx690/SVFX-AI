const { ok, err } = require('../lib/ui');
const remind = require('../lib/remind');
module.exports = {
  name: 'delremind', alias: ['cancelremind'], category: 'TOOLS',
  run: async ({ number, args, reply }) => {
    const mine = remind.list(number);
    const id = (args[0] || '').toLowerCase();
    if (id === 'all') { mine.forEach(r => remind.remove(r.id)); return reply(ok(`${mine.length} reminders deleted`)); }
    if (!mine.find(r => r.id === id)) return reply(err('Reminder not found. See .reminders'));
    remind.remove(id);
    await reply(ok('Reminder deleted'));
  }
};
