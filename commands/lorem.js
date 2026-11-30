const { card } = require('../lib/ui');
const W = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla placerat excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ');
const sentence = () => { const n = 8 + Math.floor(Math.random() * 8); const s = Array.from({ length: n }, () => W[Math.floor(Math.random() * W.length)]).join(' '); return s[0].toUpperCase() + s.slice(1) + '.'; };
module.exports = {
  name: 'lorem', alias: ['ipsum'], category: 'TOOLS',
  run: async ({ args, reply }) => {
    const n = Math.min(Math.max(parseInt(args[0], 10) || 3, 1), 12);
    await reply(card('LOREM IPSUM', [Array.from({ length: n }, sentence).join(' ')]));
  }
};
