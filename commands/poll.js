const { err } = require('../lib/ui');
// .poll Question | Option 1 | Option 2 | Option 3
module.exports = {
  name: 'poll', category: 'TOOLS',
  run: async ({ sock, from, text, reply, config }) => {
    const parts = text.split('|').map(x => x.trim()).filter(Boolean);
    if (parts.length < 3) return reply(err(`Use: ${config.prefix}poll Question | Option 1 | Option 2`));
    if (parts.length > 13) return reply(err('Maximum 12 options'));
    await sock.sendMessage(from, { poll: { name: parts[0], values: parts.slice(1), selectableCount: 1 } });
  }
};
