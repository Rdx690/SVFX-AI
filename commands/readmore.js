const { err } = require('../lib/ui');
// .readmore Visible text | Hidden text
module.exports = {
  name: 'readmore', alias: ['rm'], category: 'TOOLS',
  run: async ({ sock, from, text, reply, config }) => {
    const [a, b] = text.split('|').map(x => x.trim());
    if (!a || !b) return reply(err(`Use: ${config.prefix}readmore Visible text | Hidden text`));
    await sock.sendMessage(from, { text: a + String.fromCharCode(8206).repeat(4001) + b });
  }
};
