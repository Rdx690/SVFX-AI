const { ok } = require('../lib/ui');
const activity = require('../lib/activity');
module.exports = {
  name: 'resetactivity', alias: ['resettop'], category: 'GROUP', group: true, admin: true,
  run: async ({ from, reply, number }) => { activity.reset(number, from); await reply(ok('Activity counters reset')); }
};
