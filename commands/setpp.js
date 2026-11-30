const { ok, err } = require('../lib/ui');
const { findMedia } = require('../lib/utils');
const { setPicture } = require('../lib/pp');
module.exports = {
  name: 'setpp', alias: ['setdp'], category: 'OWNER', self: true,
  run: async ({ B, sock, msg, reply, download }) => {
    const target = findMedia(msg, ['imageMessage']);
    if (!target) return reply(err('Reply to an image'));
    await setPicture(B, sock, sock.user.id, await download(target));
    await reply(ok('Profile picture updated'));
  }
};
