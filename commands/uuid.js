const crypto = require('crypto');
const { card } = require('../lib/ui');
module.exports = { name: 'uuid', alias: ['guid'], category: 'TOOLS', run: async ({ reply }) => reply(card('UUID', [crypto.randomUUID(), crypto.randomUUID()])) };
