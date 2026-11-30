const ch = require('./channel');

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const withTimeout = (p, ms = 20000) => Promise.race([Promise.resolve(p), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
const strip = (e) => e.replace(/\uFE0F/g, '');
const BASIC = ['👍', '❤️', '😂', '😮', '😢', '🙏'];      // what channels allow when "basic reactions" is selected
const DEFAULTS = ['❤️', '🔥', '😍', '👍', '🙏', '😂'];

// every emoji (including flags, skin tones, ZWJ sequences, keycaps) found in a text
function extractEmojis(text) {
  const out = [];
  const seg = new Intl.Segmenter('en', { granularity: 'grapheme' });
  for (const { segment } of seg.segment(String(text || ''))) {
    if (/\p{Extended_Pictographic}|\p{Regional_Indicator}|^[0-9#*]\uFE0F?\u20E3$/u.test(segment)) out.push(segment);
  }
  return out;
}

// "https://whatsapp.com/channel/0029VaXXXX/123"  |  "1203...@newsletter 123"
function parseTarget(args) {
  const joined = args.join(' ');
  let m = joined.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)\/(\d+)/i);
  if (m) return { code: m[1], serverId: m[2], rest: joined.replace(m[0], ' ').replace(/https?:\/\/\S*/i, ' ') };
  m = joined.match(/(\d{15,}@newsletter)\s+(\d+)/);
  if (m) return { jid: m[1], serverId: m[2], rest: joined.replace(m[0], ' ') };
  return null;
}

async function resolveChannel(sock, t) {
  let meta = null;
  if (t.code) {
    meta = await withTimeout(sock.newsletterMetadata('invite', t.code)).catch(() => null);
    if (!meta?.id) throw new Error('Channel link is invalid or the channel was not found');
  } else {
    meta = await withTimeout(sock.newsletterMetadata('jid', t.jid)).catch(() => null);
  }
  const jid = meta?.id || t.jid;
  const mode = String(meta?.reaction_codes?.value || meta?.reaction_codes || meta?.thread_metadata?.settings?.reaction_codes?.value || 'ALL').toUpperCase();
  return { jid, name: meta?.name || meta?.thread_metadata?.name?.text || 'Channel', mode };
}

// Which of the requested emojis can this channel accept?
function allowedEmojis(requested, mode) {
  if (mode === 'NONE') return { list: [], note: 'Reactions are turned off on this channel' };
  if (mode === 'BASIC') {
    const ok = requested.filter(e => BASIC.some(b => strip(b) === strip(e)));
    return { list: ok.length ? ok : [], note: `This channel only allows: ${BASIC.join(' ')}` };
  }
  return { list: requested, note: '' };
}

// one account reacts; if it is not allowed yet it follows the channel and tries again
async function reactOnce(sock, jid, serverId, emoji) {
  const go = () => withTimeout(sock.newsletterReactMessage(jid, String(serverId), emoji));
  try { await go(); return { ok: true }; }
  catch (e1) {
    const m1 = String(e1?.message || e1);
    if (/forbidden|not-authorized|unauthorized|401|403|subscri|follow|not.?found|404/i.test(m1)) {
      await ch.follow(sock, jid);
      await sleep(900);
      try { await go(); return { ok: true, followed: true }; }
      catch (e2) { return { ok: false, error: String(e2?.message || e2).slice(0, 80) }; }
    }
    return { ok: false, error: m1.slice(0, 80) };
  }
}

// accounts: [[number, sock], ...]   -> every account reacts with one emoji (cycled through the list)
async function reactAll(accounts, jid, serverId, emojis, { delay = [900, 2000], onProgress } = {}) {
  const pool = [...emojis].sort(() => Math.random() - 0.5);
  const results = [];
  let i = 0;
  for (const [number, sock] of accounts) {
    const emoji = pool[i % pool.length];
    const r = await reactOnce(sock, jid, serverId, emoji);
    results.push({ number, emoji, ...r });
    i++;
    if (onProgress) onProgress(i, accounts.length);
    if (i < accounts.length) await sleep(delay[0] + Math.random() * (delay[1] - delay[0]));
  }
  return results;
}

module.exports = { extractEmojis, parseTarget, resolveChannel, allowedEmojis, reactOnce, reactAll, DEFAULTS, BASIC };
