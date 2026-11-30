const { card, err } = require('../lib/ui');
module.exports = {
  name: 'calc', alias: ['math'], category: 'TOOLS',
  run: async ({ text, reply, config }) => {
    const e = text.replace(/x/gi, '*').replace(/\^/g, '**').replace(/×/g, '*').replace(/÷/g, '/');
    if (!e || !/^[\d+\-*/().%\s]+$/.test(e)) return reply(err(`Use: ${config.prefix}calc 12*(3+4)`));
    let r;
    try { r = Function(`"use strict"; return (${e})`)(); } catch { return reply(err('Galat expression')); }
    if (typeof r !== 'number' || !isFinite(r)) return reply(err('Could not calculate a result'));
    await reply(card('CALC', [['Input', text], ['Result', Math.round(r * 1e10) / 1e10]]));
  }
};
