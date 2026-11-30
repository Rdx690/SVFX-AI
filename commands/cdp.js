const { ok, err } = require('../lib/ui');
const { findMedia } = require('../lib/utils');
const { setPicture } = require('../lib/pp');
const { invalidate } = require('../lib/group');
module.exports = {
  name: 'cdp', alias: ['setgdp', 'gdp'], category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ B, sock, msg, from, reply, download }) => {
    const target = findMedia(msg, ['imageMessage']);
    if (!target) return reply(err('Reply to an image (or send an image with .cdp as caption)'));
    const buf = await download(target);
    await setPicture(B, sock, from, buf);
    invalidate(sock, from);
    await reply(ok('Group picture updated'));
  }
};
