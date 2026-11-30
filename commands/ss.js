const { err } = require('../lib/ui');
const http = require('../lib/http');
const media = require('../lib/media');
module.exports = {
  name: 'ss', alias: ['screenshot', 'ssweb'], category: 'INTERNET',
  run: async ({ sock, msg, from, text, reply, config }) => {
    let u = text.trim().split(/\s+/)[0];
    if (!u) return reply(err(`Use: ${config.prefix}ss https://example.com`));
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    const { buffer } = await http.getBuffer(`https://image.thum.io/get/width/1280/crop/800/noanimate/${u}`, { max: 15 * 1024 * 1024, timeout: 60000 });
    if (media.sniff(buffer).kind !== 'image') return reply(err('Could not take a screenshot of that page'));
    await sock.sendMessage(from, { image: buffer, caption: `📸 ${u}` }, { quoted: msg });
  }
};
