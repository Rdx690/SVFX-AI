const fs = require('fs');
const path = require('path');
const { getContext, jidNum } = require('./utils');

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ago = (ms) => { const s = Math.round(ms / 1000); return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m` : s < 86400 ? `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m` : `${Math.floor(s / 86400)}d ${Math.floor(s % 86400 / 3600)}h`; };
function matches(text, kw) {
  if (!kw) return false;
  if (kw.length <= 3 || !/\s/.test(kw)) return new RegExp(`(^|[^\\p{L}\\p{N}])${esc(kw)}($|[^\\p{L}\\p{N}])`, 'iu').test(text);
  return text.includes(kw);
}

// Personal-chat automation of ONE paired number: AFK, auto reply, greeting
module.exports = function createDmAuto({ sock, number, settings }) {
  const seenFile = path.join(settings.dir, `seen_${number}.json`);
  let seen = new Set();
  try { seen = new Set(JSON.parse(fs.readFileSync(seenFile, 'utf8'))); } catch {}
  let dirty = false;
  const timer = setInterval(() => { if (dirty) { try { fs.writeFileSync(seenFile, JSON.stringify([...seen].slice(-5000))); dirty = false; } catch {} } }, 15000);
  if (timer.unref) timer.unref();

  const cool = new Map();
  const cooled = (key, ms) => { const t = Date.now(); if (t - (cool.get(key) || 0) < ms) return false; cool.set(key, t); return true; };
  const meNums = () => [sock.user?.id, sock.user?.lid].filter(Boolean).map(jidNum);
  const selfJid = () => jidNum(sock.user.id) + '@s.whatsapp.net';

  // a message from someone else
  async function incoming(msg, body, isGroup, prefix) {
    const u = settings.getUser(number);
    const from = msg.key.remoteJid;
    const isCmd = body.startsWith(prefix);

    if (u.afk && !isCmd) {                                  // AFK: private chats, or groups when you are mentioned / replied to
      let mine = !isGroup;
      if (isGroup) {
        const c = getContext(msg);
        mine = (c?.mentionedJid || []).some(j => meNums().includes(jidNum(j))) || !!(c?.participant && meNums().includes(jidNum(c.participant)));
      }
      if (mine && cooled('afk:' + from, 15 * 60 * 1000)) {
        await sock.sendMessage(from, { text: `💤 *AFK*\n━━━━━━━━━━━━━━\nI am away right now and will reply later.\n◈ *Away for* › ${ago(Date.now() - u.afk.since)}\n◈ *Reason* › ${u.afk.reason || '-'}` }, { quoted: msg });
      }
    }
    if (isGroup || isCmd || !body) return;                 // everything below is for private chats only

    const first = !seen.has(from);
    if (first) { seen.add(from); dirty = true; }
    if (first && u.greetingOn && cooled('greet:' + from, 1000)) {
      await sock.sendMessage(from, { text: String(u.greetingText || '').replace(/\{name\}/gi, msg.pushName || 'there') }, { quoted: msg });
      return;
    }
    if (u.autoreplyOn && Array.isArray(u.autoreplies) && u.autoreplies.length) {
      const low = body.toLowerCase();
      const rule = u.autoreplies.find(r => matches(low, String(r.kw).toLowerCase()));
      if (rule && cooled(`ar:${from}:${rule.kw}`, 20000)) await sock.sendMessage(from, { text: rule.reply }, { quoted: msg });
    }
  }

  // a message you sent yourself
  async function outgoing(msg, body, prefix) {
    const from = msg.key.remoteJid;
    if (from && !from.endsWith('@g.us') && !seen.has(from)) { seen.add(from); dirty = true; }   // you started this chat: never greet it
    const u = settings.getUser(number);
    if (u.afk && body && !body.startsWith(prefix) && Date.now() - u.afk.since > 30000) {
      settings.setUser(number, 'afk', null);
      await sock.sendMessage(selfJid(), { text: `✅ *AFK OFF*\n━━━━━━━━━━━━━━\nWelcome back! You were away for ${ago(Date.now() - u.afk.since)}.` });
    }
  }

  return { incoming, outgoing };
};
module.exports.matches = matches;
module.exports.ago = ago;
