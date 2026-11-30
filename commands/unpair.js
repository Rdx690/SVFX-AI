const { ok, err } = require('../lib/ui');
// .unpair 923xxxxxxxxx - log out and delete a paired session
module.exports = {
  name: 'unpair', alias: ['delpair'], category: 'OWNER', owner: true,
  run: async ({ args, reply, number, getPairedNumbers, removePairedSession, config }) => {
    const n = require('../lib/utils').normalizePhone(args[0] || '');
    if (!n) return reply(err(`Use: ${config.prefix}unpair 923xxxxxxxxx`));
    if (n === number) return reply(err('You cannot unpair the number you are using right now'));
    if (!getPairedNumbers().includes(n)) return reply(err('That number is not paired'));
    await removePairedSession(n);
    await reply(ok(`+${n} has been unpaired`));
  }
};
