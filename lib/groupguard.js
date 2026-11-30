const settings = require('./settings');
const group = require('./group');
const warns = require('./warns');
const activity = require('./activity');
const { jidNum } = require('./utils');

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hasBadWord = (text, words) => words.some(w => new RegExp(`(^|[^\\p{L}\\p{N}])${esc(String(w).toLowerCase())}($|[^\\p{L}\\p{N}])`, 'iu').test(text.toLowerCase()));

const SPAM_COUNT = 6, SPAM_WINDOW = 8000;

// Group protection of ONE paired number: activity counter, anti-spam, anti-badword
module.exports = function createGuard({ sock, number }) {
  const recent = new Map();   // "group:sender" -> [{ t, key }]
  const muted = new Map();    // "group:sender" -> until (ignore the rest of a burst)

  async function punish(from, meta, senderJid, mode, reason, keys) {
    for (const k of keys) { try { await sock.sendMessage(from, { delete: k }); } catch {} }
    if (mode === 'delete') return;
    const member = group.findMember(meta, senderJid);
    const who = jidNum(senderJid);
    if (mode === 'kick') {
      if (member) { try { await sock.groupParticipantsUpdate(from, [member.id], 'remove'); group.invalidate(sock, from); } catch {} }
      await sock.sendMessage(from, { text: `🚫 @${who} was removed (${reason})`, mentions: [member?.id || senderJid] });
      return;
    }
    // warn
    const limit = settings.getGroup(number, from).warnLimit || 3;
    const n = warns.add(number, from, who);
    if (n >= limit) {
      warns.reset(number, from, who);
      if (member) { try { await sock.groupParticipantsUpdate(from, [member.id], 'remove'); group.invalidate(sock, from); } catch {} }
      await sock.sendMessage(from, { text: `🚫 @${who} reached ${limit}/${limit} warnings and was removed (${reason})`, mentions: [member?.id || senderJid] });
    } else {
      await sock.sendMessage(from, { text: `⚠️ @${who} warned for ${reason} (${n}/${limit})`, mentions: [member?.id || senderJid] });
    }
  }

  async function handle(msg, body) {
    const from = msg.key.remoteJid;
    const senderJid = msg.key.fromMe ? sock.user.id : (msg.key.participantAlt || msg.key.participant);
    if (!senderJid) return;
    activity.record(number, from, jidNum(senderJid));
    if (msg.key.fromMe) return;

    const g = settings.getGroup(number, from);
    const checkWords = g.antibadword !== 'off' && Array.isArray(g.badwords) && g.badwords.length && body;
    const checkSpam = g.antispam !== 'off';
    if (!checkWords && !checkSpam) return;

    const meta = await group.getMeta(sock, from);
    if (!group.isAdminOf(meta, group.botJids(sock))) return;                                   // bot cannot act
    if (group.isAdminOf(meta, [msg.key.participant, msg.key.participantAlt])) return;          // admins are exempt

    if (checkWords && hasBadWord(body, g.badwords)) { await punish(from, meta, senderJid, g.antibadword, 'a banned word', [msg.key]); return; }

    if (checkSpam) {
      const k = `${from}:${jidNum(senderJid)}`;
      const now = Date.now();
      if ((muted.get(k) || 0) > now) { try { await sock.sendMessage(from, { delete: msg.key }); } catch {} return; }
      const list = (recent.get(k) || []).filter(x => now - x.t < SPAM_WINDOW);
      list.push({ t: now, key: msg.key });
      recent.set(k, list);
      if (list.length >= SPAM_COUNT) {
        recent.delete(k); muted.set(k, now + 5000);
        await punish(from, meta, senderJid, g.antispam, 'spamming', list.map(x => x.key));
      }
    }
  }
  return { handle };
};
module.exports.hasBadWord = hasBadWord;
