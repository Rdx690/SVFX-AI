const { unwrap, getType, MEDIA } = require('./utils');

const SKIP = new Set(['protocolMessage', 'senderKeyDistributionMessage', 'reactionMessage', 'pollUpdateMessage', 'messageContextInfo', 'keepInChatMessage']);
const MAX_BYTES = 60 * 1024 * 1024;
const MAX_STORE = 3000;
const pn = (list) => list.find(j => j && j.endsWith('@s.whatsapp.net')) || list.find(Boolean);

module.exports = function createAntiDelete({ B, sock, number, settings, logger, timezone }) {
  const store = new Map();
  const handled = new Set();
  const cfg = () => settings.getUser(number);

  function isRevoke(m) {
    const p = m?.message && unwrap(m.message)?.protocolMessage;
    return !!p?.key?.id && (p.type === 0 || p.type === 'REVOKE' || p.type == null);
  }

  // store every incoming message (media is downloaded right away, before it can be deleted)
  function save(m) {
    try {
      if (!cfg().antidelete) return;
      if (!m?.message || !m.key?.id || m.key.fromMe) return;
      const jid = m.key.remoteJid;
      if (!jid || jid === 'status@broadcast' || jid.endsWith('@newsletter')) return;
      const msg = unwrap(m.message);
      const type = getType(msg);
      if (!type || SKIP.has(type)) return;

      let bufferPromise = null;
      if (MEDIA.has(type)) {
        const size = Number(msg[type]?.fileLength || 0);
        if (size < MAX_BYTES) {
          bufferPromise = B.downloadMediaMessage(m, 'buffer', {}, { logger, reuploadRequest: sock.updateMediaMessage })
            .catch(e => { console.log('  ! antidelete media download failed:', e.message); return null; });
        }
      }
      store.set(m.key.id, { m, msg, type, bufferPromise });
      if (store.size > MAX_STORE) store.delete(store.keys().next().value);
    } catch (e) { console.log('  ! antidelete save:', e.message); }
  }

  async function recover(id) {
    const c = cfg();
    if (!c.antidelete || handled.has(id)) return false;
    const e = store.get(id);
    if (!e) return false;
    handled.add(id);
    if (handled.size > 3000) handled.delete(handled.values().next().value);
    store.delete(id);

    const buffer = e.bufferPromise ? await e.bufferPromise : null;
    const { m, msg, type } = e;
    const chat = m.key.remoteJid;
    const isGroup = chat.endsWith('@g.us');

    let chatName = 'Private';
    if (isGroup) { try { chatName = (await sock.groupMetadata(chat)).subject; } catch { chatName = 'Group'; } }

    const user = isGroup ? pn([m.key.participantAlt, m.key.participant]) : pn([m.key.remoteJidAlt, m.key.remoteJid]);
    const ts = Number(typeof m.messageTimestamp === 'object' && m.messageTimestamp?.toNumber ? m.messageTimestamp.toNumber() : m.messageTimestamp) || Math.floor(Date.now() / 1000);
    let time = '';
    try { time = new Date(ts * 1000).toLocaleString('en-GB', { timeZone: timezone || 'Asia/Dhaka', hour12: true }); } catch { time = new Date(ts * 1000).toLocaleString(); }

    const head = `🗑️ *ANTI DELETE*\n━━━━━━━━━━━━━━━━\n*User:* @${String(user).split('@')[0].split(':')[0]}\n*Chat:* ${chatName}\n*Type:* ${(type === 'conversation' || type === 'extendedTextMessage') ? 'text' : type.replace('Message', '')}\n*Time:* ${time}\n━━━━━━━━━━━━━━━━`;
    const body = msg[type] || {};
    const mentions = [user, ...(body.contextInfo?.mentionedJid || [])].filter(Boolean);
    const to = c.adMode === 'inbox'
      ? String(sock.user.id).split(':')[0].split('@')[0] + '@s.whatsapp.net'
      : chat;
    const cap = body.caption ? `${head}\n\n${body.caption}` : head;
    const mime = body.mimetype;

    try {
      if (buffer && type === 'imageMessage') await sock.sendMessage(to, { image: buffer, caption: cap, mentions });
      else if (buffer && type === 'videoMessage') await sock.sendMessage(to, { video: buffer, caption: cap, mentions });
      else if (buffer && type === 'audioMessage') {
        await sock.sendMessage(to, { text: head, mentions });
        await sock.sendMessage(to, { audio: buffer, mimetype: mime || 'audio/ogg; codecs=opus', ptt: !!body.ptt });
      } else if (buffer && type === 'stickerMessage') {
        await sock.sendMessage(to, { text: head, mentions });
        await sock.sendMessage(to, { sticker: buffer });
      } else if (buffer && type === 'documentMessage') {
        await sock.sendMessage(to, { document: buffer, mimetype: mime, fileName: body.fileName || 'file', caption: cap, mentions });
      } else if (type === 'locationMessage') {
        await sock.sendMessage(to, { text: `${head}\n📍 ${body.degreesLatitude}, ${body.degreesLongitude}\nhttps://maps.google.com/?q=${body.degreesLatitude},${body.degreesLongitude}`, mentions });
      } else if (type === 'contactMessage' && body.vcard) {
        await sock.sendMessage(to, { text: head, mentions });
        await sock.sendMessage(to, { contacts: { displayName: body.displayName || 'Contact', contacts: [{ vcard: body.vcard }] } });
      } else {
        const txt = msg.conversation || msg.extendedTextMessage?.text || body.caption || '';
        const note = MEDIA.has(type) ? '\n⚠️ Media could not be recovered' : '';
        await sock.sendMessage(to, { text: `${head}\n${txt}${note}`.trim(), mentions });
      }
    } catch (err) {
      console.log('  ! antidelete send failed:', err.message);
      try { await sock.sendMessage(to, { text: `${head}\n⚠️ Send error: ${err.message}`, mentions }); } catch {}
    }
    return true;
  }

  async function handleRevoke(m) {
    if (m.key.fromMe) return false; // deleted by the account owner
    const p = unwrap(m.message).protocolMessage;
    if (p.key?.fromMe) return false;
    return recover(p.key.id);
  }

  const get = (id) => store.get(id);
  return { save, isRevoke, handleRevoke, recover, get };
};
