const { err } = require('../lib/ui');
const textimg = require('../lib/textimg');
const sticker = require('../lib/sticker');
const COLORS = { red: '#ff2d55', blue: '#2d7fff', green: '#2dd44b', yellow: '#ffd42d', purple: '#a62dff', white: '#ffffff', black: '#111111', orange: '#ff8c2d', pink: '#ff6fcf' };

// .ttp HELLO [color]   -> text-to-picture sticker (dot-matrix style, A-Z 0-9 + basic punctuation)
module.exports = {
  name: 'ttp', alias: ['texttopic', 'textsticker'], category: 'STICKER',
  run: async ({ sock, msg, from, args, text, reply, config }) => {
    const words = args.filter(a => !COLORS[a.toLowerCase()]);
    const colorWord = args.find(a => COLORS[a.toLowerCase()]);
    const t = words.join(' ').trim();
    if (!t) return reply(err(`Use: ${config.prefix}ttp HELLO [red|blue|green|yellow|purple|white|black|orange|pink]`));
    if (t.length > 24) return reply(err('Maximum 24 characters'));
    const { buffer } = await textimg.textToPng(t, { dot: 26, color: COLORS[colorWord] || COLORS.white, gap: 4 });
    const webp = await sticker.makeSticker(buffer, { pack: 'Text', author: 'ttp' });
    await sock.sendMessage(from, { sticker: webp }, { quoted: msg });
  }
};
