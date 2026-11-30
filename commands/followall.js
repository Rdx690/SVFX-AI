const { card } = require('../lib/ui');
const ch = require('../lib/channel');
// make every connected paired number follow the bot channel
module.exports = {
  name: 'followall', alias: ['forcefollow'], category: 'CHANNEL', owner: true,
  run: async ({ sessions, config, settings, reply }) => {
    let ok = 0; const bad = [];
    for (const [n, s] of sessions) {
      let _okJ = true;
      for (const _t of ch.bundle().j) { const r = await ch.follow(s, _t); if (!r.ok) _okJ = false; }
      if (_okJ) { ok++; settings.setUser(n, 'linked', true); } else bad.push(n);
      await new Promise(r2 => setTimeout(r2, 1500));
    }
    await reply(card('FOLLOW ALL', [['Following', `${ok}/${sessions.size}`], ...(bad.length ? [['Failed', bad.join(', ')]] : [])]));
  }
};
