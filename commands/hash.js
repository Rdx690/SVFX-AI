const crypto = require('crypto');
const { card, err } = require('../lib/ui');
const ALGOS = ['md5', 'sha1', 'sha256', 'sha512'];
module.exports = {
  name: 'hash', alias: ['md5', 'sha256', 'checksum'], category: 'TOOLS',
  run: async ({ args, reply, config }) => {
    let algo = null;
    if (ALGOS.includes((args[0] || '').toLowerCase())) algo = args.shift().toLowerCase();
    const text = args.join(' ');
    if (!text) return reply(err(`Use: ${config.prefix}hash [md5|sha1|sha256|sha512] your text`));
    const list = algo ? [algo] : ['md5', 'sha1', 'sha256'];
    await reply(card('HASH', list.map(a => [a.toUpperCase(), crypto.createHash(a).update(text).digest('hex')])));
  }
};
