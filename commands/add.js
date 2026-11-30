const { card, err } = require('../lib/ui');
const { digitsList, getContext, unwrap, getType, normalizePhone } = require('../lib/utils');
const { pIds } = require('../lib/group');

// .add 92xxx 92yyy  |  or reply to a message / contact card containing numbers
module.exports = {
  name: 'add', category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, msg, args, from, reply, meta }) => {
    const nums = new Set(digitsList(args));
    const q = unwrap(getContext(msg)?.quotedMessage);
    if (q) {
      const txt = q.conversation || q.extendedTextMessage?.text || '';
      (txt.match(/\+?\d[\d\s-]{6,16}\d/g) || []).forEach(x => { const d = normalizePhone(x); if (d.length >= 7 && d.length <= 15) nums.add(d); });
      const vcards = [q.contactMessage?.vcard, ...(q.contactsArrayMessage?.contacts || []).map(c => c.vcard)].filter(Boolean);
      vcards.forEach(v => { const m = v.match(/waid=(\d+)/); if (m) nums.add(m[1]); });
    }
    if (!nums.size) return reply(err('Provide a number (.add 923xx) or reply to a message / contact card with a number'));

    let code = null;
    const rows = [];
    for (const n of nums) {
      if (meta.participants.some(p => pIds(p).includes(n))) { rows.push([`+${n}`, '⚠️ Already in the group']); continue; }
      try {
        const res = await sock.groupParticipantsUpdate(from, [n + '@s.whatsapp.net'], 'add');
        const st = String(res?.[0]?.status || '');
        if (st === '200') rows.push([`+${n}`, '✅ Added']);
        else if (st === '403') {
          try {
            code = code || await sock.groupInviteCode(from);
            await sock.sendMessage(n + '@s.whatsapp.net', { text: `👋 You have been invited to join *${meta.subject}*:\nhttps://chat.whatsapp.com/${code}` });
            rows.push([`+${n}`, '📩 Privacy settings blocked the add, invite link sent']);
          } catch { rows.push([`+${n}`, '❌ Privacy settings (invite could not be sent)']); }
        }
        else if (st === '408') rows.push([`+${n}`, '❌ Left the group recently']);
        else if (st === '409') rows.push([`+${n}`, '⚠️ Already in the group']);
        else if (st === '404') rows.push([`+${n}`, '❌ Not on WhatsApp']);
        else rows.push([`+${n}`, `❌ Failed (${st || 'unknown'})`]);
      } catch (e) { rows.push([`+${n}`, `❌ ${e.message}`]); }
    }
    await reply(card('ADD', rows));
  }
};
