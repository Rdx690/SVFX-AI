const { err } = require('../lib/ui');
const { findMedia } = require('../lib/utils');
const textimg = require('../lib/textimg');
const POS = ['bottom-right', 'bottom-left', 'top-right', 'top-left', 'center'];
const COLORS = { red: '#ff2d55', blue: '#2d7fff', green: '#2dd44b', yellow: '#ffd42d', white: '#ffffff', black: '#111111' };

// reply to an image: .watermark My Brand [position] [color]
module.exports = {
  name: 'watermark', alias: ['addwm', 'wmtext'], category: 'TOOLS',
  run: async ({ sock, msg, from, args, reply, download, config }) => {
    const target = findMedia(msg, ['imageMessage']);
    if (!target) return reply(err('Reply to an image'));
    const position = args.find(a => POS.includes(a.toLowerCase())) || 'bottom-right';
    const colorWord = args.find(a => COLORS[a.toLowerCase()]);
    const words = args.filter(a => !POS.includes(a.toLowerCase()) && !COLORS[a.toLowerCase()]);
    const text = words.join(' ').trim();
    if (!text) return reply(err(`Use: ${config.prefix}watermark My Brand [${POS.join('|')}] [${Object.keys(COLORS).join('|')}]`));
    if (text.length > 30) return reply(err('Maximum 30 characters'));
    const buf = await download(target);
    const out = await textimg.watermark(buf, text, { position, color: COLORS[colorWord] || COLORS.white }).catch(e => { throw new Error('Could not add the watermark: ' + e.message); });
    await sock.sendMessage(from, { image: out, caption: `💧 "${text}"` }, { quoted: msg });
  }
};
