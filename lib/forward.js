const { unwrap, getType, jidNum } = require('./utils');
const { sendAudio, sendFiles } = require('./send');
const http = require('./http');
const media = require('./media');

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// Turn raw WhatsApp / Baileys errors into something readable
function explain(e, jid = '') {
  const msg = String(e?.message || e || 'Failed');
  const channel = jid.endsWith('@newsletter');
  if (/forbidden|not-authorized|unauthorized|403|401|permission/i.test(msg))
    return channel ? 'Not allowed: the bot WhatsApp account must be the OWNER or an ADMIN of this channel to post' : 'Not allowed to send there';
  if (/timed out|timeout|408/i.test(msg))
    return channel ? 'WhatsApp did not respond (timed out). Usually this means the bot account is not an admin of the channel. Try again once.' : 'Timed out, please try again';
  if (/item-not-found|not-found|404/i.test(msg)) return channel ? 'Channel not found (check the JID)' : 'Chat not found';
  if (/rate|overlimit|429/i.test(msg)) return 'WhatsApp rate limit, wait a minute and retry';
  return msg.slice(0, 120);
}
const G_RE = /chat\.whatsapp\.com\/([A-Za-z0-9]{10,})/i;
const C_RE = /whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i;
const KEYWORDS = new Set(['channel', 'newsletter', 'group', 'number', 'jid', 'chat', 'user']);

// Look up a channel (name + existence). Never throws.
async function channelInfo(sock, jid) {
  try {
    const c = await sock.newsletterMetadata('jid', jid);
    return { name: c?.name || c?.thread_metadata?.name?.text || null, exists: !!c };
  } catch { return { name: null, exists: null }; }
}

// Turn one token (jid / group url / channel url / number / keyword) into a JID
async function resolveTarget(sock, token, hint, ctx) {
  const t = String(token).trim();
  const low = t.toLowerCase();

  if (low === 'here' || low === 'this') return { jid: ctx.from, label: 'This chat' };
  if (low === 'me' || low === 'self') return { jid: jidNum(sock.user.id) + '@s.whatsapp.net', label: 'Yourself' };

  let m = t.match(G_RE);
  if (m) {
    const info = await sock.groupGetInviteInfo(m[1]).catch(() => null);
    if (!info) throw new Error('Group link is invalid or expired');
    try { await sock.groupMetadata(info.id); }
    catch { throw new Error(`Bot is not a member of "${info.subject}" (use .join <link> first)`); }
    return { jid: info.id, label: info.subject };
  }

  m = t.match(C_RE);
  if (m) {
    const c = await sock.newsletterMetadata('invite', m[1]).catch(() => null);
    if (!c?.id) throw new Error('Channel link is invalid');
    return { jid: c.id, label: c.name || c.thread_metadata?.name?.text || 'Channel' };
  }

  if (/@newsletter$/.test(t)) {
    const info = await channelInfo(sock, t);
    return { jid: t, label: info.name || 'Channel' };
  }
  if (/@(g\.us|s\.whatsapp\.net|lid)$/.test(t)) return { jid: t, label: t.endsWith('@g.us') ? 'Group' : '+' + jidNum(t) };

  const digits = t.replace(/[^\d-]/g, '');
  if (hint === 'channel' || hint === 'newsletter') {
    if (digits.replace(/\D/g, '').length >= 15) {
      const jid = digits.replace(/\D/g, '') + '@newsletter';
      const info = await channelInfo(sock, jid);
      return { jid, label: info.name || 'Channel' };
    }
    throw new Error('Invalid channel JID');
  }
  if (hint === 'group') {
    if (/^\d{5,}-\d+$/.test(digits) || digits.replace(/\D/g, '').length >= 15) return { jid: digits + '@g.us', label: 'Group' };
    throw new Error('Invalid group JID');
  }
  const num = t.replace(/\D/g, '');
  if (num.length >= 7 && num.length <= 15) {
    const r = await sock.onWhatsApp(num).catch(() => null);
    const x = Array.isArray(r) ? r[0] : null;
    if (x && x.exists === false) throw new Error(`+${num} is not on WhatsApp`);
    return { jid: x?.jid || num + '@s.whatsapp.net', label: '+' + num };
  }
  throw new Error(`Cannot understand "${t}"`);
}

// Send the quoted message as a fresh copy (works for any chat, including channels)
async function copyTo(sock, jid, q, download) {
  const m = unwrap(q.message);
  const t = getType(m);
  const c = m[t] || {};
  const media = ['imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage', 'documentMessage'];
  if (media.includes(t)) {
    const buf = await download(q);
    if (t === 'imageMessage') return sock.sendMessage(jid, { image: buf, caption: c.caption || '' });
    if (t === 'videoMessage') return sock.sendMessage(jid, { video: buf, caption: c.caption || '', gifPlayback: !!c.gifPlayback });
    if (t === 'audioMessage') return sendAudio(sock, jid, buf, { ptt: !!c.ptt });                 // songs go out as .opus
    if (t === 'stickerMessage') return sock.sendMessage(jid, { sticker: buf });
    if (t === 'documentMessage' && /^audio\//i.test(c.mimetype || '')) return sendAudio(sock, jid, buf);   // a song sent as a file
    return sock.sendMessage(jid, { document: buf, mimetype: c.mimetype, fileName: c.fileName || 'file', caption: c.caption || '' });
  }
  if (t === 'contactMessage') return sock.sendMessage(jid, { contacts: { displayName: c.displayName || 'Contact', contacts: [{ vcard: c.vcard }] } });
  if (t === 'locationMessage') return sock.sendMessage(jid, { location: { degreesLatitude: c.degreesLatitude, degreesLongitude: c.degreesLongitude, name: c.name } });
  const text = m.conversation || m.extendedTextMessage?.text || '';
  if (!text) throw new Error('This message type cannot be forwarded');
  return sock.sendMessage(jid, { text });
}

// Real WhatsApp "Forwarded" message when possible, otherwise a copy
const isSong = (q) => { const m = unwrap(q.message); const t = getType(m); return t === 'audioMessage' || (t === 'documentMessage' && /^audio\//i.test(m[t]?.mimetype || '')); };

async function forwardTo(sock, jid, q, { copy = false, download } = {}) {
  if (!copy && !jid.endsWith('@newsletter') && !isSong(q)) {
    try { return await sock.sendMessage(jid, { forward: { key: q.key, message: q.message } }); } catch {}
  }
  // channels (and copy mode): send a fresh message, retry once on a timeout
  let last;
  for (let i = 0; i < (jid.endsWith('@newsletter') ? 2 : 1); i++) {
    try { return await copyTo(sock, jid, q, download); }
    catch (e) { last = e; if (!/timed out|timeout|408/i.test(String(e?.message))) break; await sleep(1500); }
  }
  console.log(`  ! forward to ${jid} failed:`, last?.message || last);
  throw new Error(explain(last, jid));
}

const DIRECT_EXT = /\.(mp3|m4a|ogg|opus|wav|aac|flac|mp4|mov|webm|mkv|jpg|jpeg|png|webp|gif|pdf|zip|apk)(\?|#|$)/i;

// Download a link (direct file, or any social link through the downloader API) and send it
async function urlTo(sock, jid, url, { getMedia } = {}) {
  let files = [], links = [];
  if (DIRECT_EXT.test(url)) {
    const { buffer } = await http.getBuffer(url, { max: 90 * 1024 * 1024 });
    const n = await media.normalise(buffer);
    if (['text', 'unknown'].includes(n.kind)) throw new Error('That link is not a media file');
    files = [n];
  } else {
    const r = await getMedia(url, { want: 'auto' });
    files = r.files; links = r.links;
  }
  try { await sendFiles(sock, jid, files, ''); }
  catch (e) { console.log(`  ! media to ${jid} failed:`, e.message); throw new Error(explain(e, jid)); }
  for (const l of links) await sock.sendMessage(jid, { text: l });
}

// Plain text to any target (used by ".forward <target> | your text")
async function textTo(sock, jid, text) {
  let last;
  for (let i = 0; i < (jid.endsWith('@newsletter') ? 2 : 1); i++) {
    try { return await sock.sendMessage(jid, { text }); }
    catch (e) { last = e; if (!/timed out|timeout|408/i.test(String(e?.message))) break; await sleep(1500); }
  }
  console.log(`  ! text to ${jid} failed:`, last?.message || last);
  throw new Error(explain(last, jid));
}

module.exports = { resolveTarget, forwardTo, textTo, urlTo, copyTo, explain, sleep, KEYWORDS };
