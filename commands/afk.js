const { card } = require('../lib/ui');
const { ago } = require('../lib/dmauto');
// .afk <reason>  -> people who message you (or mention you in groups) get an automatic "I am away" reply
// .afk off       -> back online (also happens automatically when you send a normal message)
module.exports = {
  name: 'afk', alias: ['away'], category: 'PERSONAL', self: true,
  run: async ({ text, settings, number, reply }) => {
    if (/^(off|back|stop)$/i.test(text.trim())) {
      const u = settings.getUser(number);
      settings.setUser(number, 'afk', null);
      return reply(card('AFK', [['Status', '✅ OFF'], ...(u.afk ? [['Was away', ago(Date.now() - u.afk.since)]] : [])]));
    }
    settings.setUser(number, 'afk', { since: Date.now(), reason: text.trim().slice(0, 150) });
    await reply(card('AFK', [['Status', '💤 ON'], ['Reason', text.trim() || '-'], ['Ends', 'when you send a normal message, or .afk off']]));
  }
};
