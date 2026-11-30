const { card, err } = require('../lib/ui');
const UP = ['\u030d', '\u030e', '\u0304', '\u0305', '\u033f', '\u0311', '\u0306', '\u0310', '\u0352', '\u0357', '\u0351', '\u0307', '\u0308', '\u030a', '\u0342', '\u0343', '\u0344', '\u034a', '\u034b', '\u034c', '\u0303', '\u0302', '\u030c', '\u0350', '\u0300', '\u0301', '\u030b', '\u030f', '\u0312', '\u0313', '\u0314', '\u033d', '\u0309', '\u0363', '\u0364', '\u0365'];
const DOWN = ['\u0316', '\u0317', '\u0318', '\u0319', '\u031c', '\u031d', '\u031e', '\u031f', '\u0320', '\u0324', '\u0325', '\u0326', '\u0329', '\u032a', '\u032b', '\u032c', '\u032d', '\u032e', '\u032f', '\u0330', '\u0331', '\u0332', '\u0333', '\u0339', '\u033a', '\u033b', '\u033c', '\u0345', '\u0347', '\u0348', '\u0349', '\u034d', '\u034e', '\u0353', '\u0354', '\u0355', '\u0356', '\u0359', '\u035a'];
const MID = ['\u0315', '\u031b', '\u0340', '\u0341', '\u0358', '\u0321', '\u0322', '\u0327', '\u0328', '\u0334', '\u0335', '\u0336', '\u0337', '\u0338'];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
module.exports = {
  name: 'zalgo', alias: ['corrupt', 'glitch'], category: 'FUN',
  run: async ({ msg, text, reply, config }) => {
    const t = (text || require('../lib/utils').quotedText(msg)).slice(0, 100);
    if (!t) return reply(err(`Use: ${config.prefix}zalgo Hello`));
    const out = [...t].map(c => {
      if (c === ' ') return c;
      let s = c;
      for (let i = 0; i < 3 + Math.floor(Math.random() * 4); i++) s += pick(UP);
      for (let i = 0; i < 3 + Math.floor(Math.random() * 4); i++) s += pick(DOWN);
      if (Math.random() < 0.3) s += pick(MID);
      return s;
    }).join('');
    await reply(card('ZALGO', [out]));
  }
};
