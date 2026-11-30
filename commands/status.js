const { card, err } = require('../lib/ui');
const web = require('../lib/web');
module.exports = {
  name: 'status', alias: ['isup', 'up', 'down'], category: 'WEB',
  run: async ({ text, reply, config }) => {
    if (!text) return reply(err(`Use: ${config.prefix}status example.com`));
    const target = text.trim().split(/\s+/)[0];
    const r = await web.safeFetch(target, { body: false, timeout: 15000 }).catch(e => ({ error: e.message }));
    if (r.error) return reply(card('SITE STATUS', [['Site', target.slice(0, 60)], ['State', '🔴 DOWN / unreachable'], ['Reason', r.error]]));
    await reply(card('SITE STATUS', [['Site', web.hostFile(r.url)], ['State', r.status < 500 ? '🟢 UP' : '🟠 Server error'], ['HTTP', r.status], ['Response', r.ms + ' ms'], ['Server', r.headers.get('server') || '-'], ['Final URL', r.url.slice(0, 90)]]));
  }
};
