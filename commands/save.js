const { card, err } = require('../lib/ui');
const { getQuoted, getContext, getType, unwrap, jidNum } = require('../lib/utils');

// Reply to a status (or any photo / video / audio / text) with .save
// -> the file is downloaded and sent to YOUR own chat (never to the person who posted the status)
// .save here   -> send it in the current chat instead
module.exports = {
  name: 'save', alias: ['savestatus', 'statussave', 'dlstatus', 'download2'], category: 'TOOLS',
  run: async ({ sock, msg, from, args, isSelf, reply, download }) => {
    const q = getQuoted(msg);
    if (!q) return reply(err('Reply to a status (or a photo / video / audio) with .save'));

    const info = getContext(msg) || {};
    const fromStatus = info.remoteJid === 'status@broadcast' || q.key.remoteJid === 'status@broadcast';
    const inner = unwrap(q.message);
    const type = getType(inner);
    const me = jidNum(sock.user.id) + '@s.whatsapp.net';
    const here = (args[0] || '').toLowerCase() === 'here';
    // the account owner gets it in their own chat by default (so a status-poster never sees it); anyone else just gets it in the current chat
    const dest = here || !isSelf ? from : me;
    const poster = info.participant ? '+' + jidNum(info.participant) : 'Unknown';
    const head = card(fromStatus ? 'STATUS SAVED' : 'SAVED', [['From', poster], ['Type', String(type || '').replace('Message', '') || 'text']]);

    // a reply to a status is visible to the poster: remove our ".save" message so they never see it
    // only the message's own sender can delete it; other people's .save stays visible, which is fine since they are not replying to a real status
    const hide = async () => { if (fromStatus && msg.key.fromMe) { try { await sock.sendMessage(from, { delete: msg.key }); } catch {} } };

    const media = ['imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage', 'documentMessage'];
    if (media.includes(type)) {
      let buf;
      try { buf = await download(q); }
      catch (e) { await hide(); return sock.sendMessage(dest, { text: err('Could not download it (the status may have expired): ' + e.message) }); }
      const c = inner[type] || {};
      const cap = head + (c.caption ? `\n\n${c.caption}` : '');
      if (type === 'imageMessage') await sock.sendMessage(dest, { image: buf, caption: cap });
      else if (type === 'videoMessage') await sock.sendMessage(dest, { video: buf, caption: cap, gifPlayback: !!c.gifPlayback });
      else if (type === 'audioMessage') { await sock.sendMessage(dest, { text: head }); await sock.sendMessage(dest, { audio: buf, mimetype: c.mimetype || 'audio/ogg; codecs=opus', ptt: !!c.ptt }); }
      else if (type === 'stickerMessage') { await sock.sendMessage(dest, { text: head }); await sock.sendMessage(dest, { sticker: buf }); }
      else await sock.sendMessage(dest, { document: buf, mimetype: c.mimetype, fileName: c.fileName || 'file', caption: cap });
      return hide();
    }

    const text = inner?.conversation || inner?.extendedTextMessage?.text;
    if (text) { await sock.sendMessage(dest, { text: `${head}\n\n${text}` }); return hide(); }
    await hide();
    await reply(err('That message type cannot be saved'));
  }
};
