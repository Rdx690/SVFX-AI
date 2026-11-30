const { card } = require('../lib/ui');
const remind = require('../lib/remind');
module.exports = {
  name: 'reminders', alias: ['myreminders'], category: 'TOOLS',
  run: async ({ number, reply, config }) => {
    const l = remind.list(number);
    await reply(card('REMINDERS', [['Pending', l.length], ...l.map(r => `${r.id} • ${new Date(r.at).toLocaleString('en-GB', { timeZone: config.timezone || 'Asia/Dhaka', hour12: true })} • ${r.text.slice(0, 40)}`)]));
  }
};
