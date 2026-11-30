// Set a profile picture (group or own): Baileys first, raw query as fallback
async function prepare(buffer) {
  try {
    const sharp = require('sharp');
    return await sharp(buffer).resize(640, 640, { fit: 'cover' }).jpeg({ quality: 90 }).toBuffer();
  } catch { return buffer; }
}

async function setPicture(B, sock, jid, buffer) {
  try {
    await sock.updateProfilePicture(jid, buffer);
  } catch (first) {
    const img = await prepare(buffer);
    const target = B.jidNormalizedUser ? B.jidNormalizedUser(jid) : jid;
    await sock.query({
      tag: 'iq',
      attrs: { target, to: '@s.whatsapp.net', type: 'set', xmlns: 'w:profile:picture' },
      content: [{ tag: 'picture', attrs: { type: 'image' }, content: img }]
    });
  }
}
module.exports = { setPicture };
