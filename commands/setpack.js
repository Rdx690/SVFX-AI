const { card, err } = require('../lib/ui');
// .setpack Pack | Author  - default pack/author used by .sticker / .steal
module.exports = {
  name: 'setpack', alias: ['setwm'], category: 'STICKER', self: true,
  run: async ({ text, settings, number, reply, config }) => {
    if (!text) {
      const u = settings.getUser(number);
      return reply(card('STICKER PACK', [['Pack', u.stickerPack || settings.get().name], ['Author', u.stickerAuthor || 'Sticker'], ['Change', `${config.prefix}setpack Pack | Author`]]));
    }
    const [pack, author] = text.split('|').map(x => x.trim());
    if (!pack) return reply(err('Provide a pack name. Example: .setpack My Pack | My Name'));
    settings.setUser(number, 'stickerPack', pack);
    settings.setUser(number, 'stickerAuthor', author || '');
    await reply(card('STICKER PACK', [['Pack', pack], ['Author', author || '(empty)']]));
  }
};
