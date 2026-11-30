const SKIP_KEYS = new Set(['messageContextInfo', 'senderKeyDistributionMessage']);

function unwrap(message) {
  let m = message;
  for (let i = 0; i < 6 && m; i++) {
    const inner = m.ephemeralMessage?.message || m.viewOnceMessage?.message ||
      m.viewOnceMessageV2?.message || m.viewOnceMessageV2Extension?.message ||
      m.documentWithCaptionMessage?.message;
    if (!inner) break;
    m = inner;
  }
  return m;
}

const getType = (m) => (m ? Object.keys(m).find(k => !SKIP_KEYS.has(k)) : undefined);

function getBody(m) {
  const x = unwrap(m?.message);
  if (!x) return '';
  return x.conversation || x.extendedTextMessage?.text || x.imageMessage?.caption ||
    x.videoMessage?.caption || x.documentMessage?.caption || '';
}

const jidNum = (jid) => String(jid || '').split('@')[0].split(':')[0];

function getContext(m) {
  const x = unwrap(m?.message);
  const t = getType(x);
  return (t && x[t]?.contextInfo) || null;
}

function getQuoted(m) {
  const c = getContext(m);
  if (!c?.quotedMessage) return null;
  return {
    key: { remoteJid: c.remoteJid || m.key.remoteJid, id: c.stanzaId, participant: c.participant, fromMe: false },
    message: c.quotedMessage
  };
}

const MEDIA = new Set(['imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage', 'documentMessage']);

module.exports = { unwrap, getType, getBody, jidNum, getContext, getQuoted, MEDIA };

// ---------- extra helpers ----------
const digitsList = (args) => args.map(a => normalizePhone(a)).filter(d => d.length >= 7 && d.length <= 15);
const getMentions = (m) => getContext(m)?.mentionedJid || [];
const quotedParticipant = (m) => getContext(m)?.participant || null;

// mention > reply > number
function pickTargets(m, args = []) {
  const out = [], seen = new Set();
  const push = (jid) => { if (!jid) return; const n = jidNum(jid); if (seen.has(n)) return; seen.add(n); out.push(jid); };
  getMentions(m).forEach(push);
  if (!out.length) push(quotedParticipant(m));
  digitsList(args).forEach(d => push(d + '@s.whatsapp.net'));
  return out;
}

function quotedText(m) {
  const q = unwrap(getContext(m)?.quotedMessage);
  return q ? (q.conversation || q.extendedTextMessage?.text || q.imageMessage?.caption || q.videoMessage?.caption || '') : '';
}

function findMedia(m, types = ['imageMessage']) {
  const q = getQuoted(m);
  if (q && types.includes(getType(unwrap(q.message)))) return q;
  if (types.includes(getType(unwrap(m.message)))) return m;
  return null;
}

const fmtDate = (ts, tz = 'Asia/Dhaka') => {
  try { return new Date(Number(ts) * 1000).toLocaleString('en-GB', { timeZone: tz, hour12: true }); }
  catch { return String(ts); }
};

Object.assign(module.exports, { digitsList, getMentions, quotedParticipant, pickTargets, quotedText, findMedia, fmtDate });

// 0171234567 / 171234567 / +880 0171234567  ->  880171234567
function normalizePhone(input, cc) {
  cc = cc || require('../config').defaultCountryCode || '';
  let n = String(input || '').replace(/\D/g, '').replace(/^00+/, '');
  if (cc && n.startsWith('0')) n = cc + n.replace(/^0+/, '');
  else if (cc === '92' && /^3\d{9}$/.test(n)) n = '92' + n;
  else if (cc === '92' && /^920\d{10}$/.test(n)) n = '92' + n.slice(3);
  return n;
}
module.exports.normalizePhone = normalizePhone;
