const { card, err } = require('../lib/ui');
const { getQuoted, findMedia } = require('../lib/utils');
const { resolveTarget, forwardTo, textTo, urlTo, sleep, KEYWORDS } = require('../lib/forward');
const { getMedia } = require('../lib/multidown');

// .forward <targets...>             (reply to the message you want to forward)
// .forward <targets...> | text      (send your own text, no reply needed)
// .forward <targets...> | <link>    (download a song / video / image from a link and send it; songs go as .opus)
// targets: number | group JID | group link | channel JID | channel link | here | me | groups
// optional words: channel / group / number (hint), -c (send a copy without the "Forwarded" tag)
module.exports = {
  name: 'forward', alias: ['fwd'], category: 'FORWARD',
  run: async (ctx) => {
    const { sock, msg, args, reply, download, isOwner } = ctx;
    const raw = args.join(' ');
    const bar = raw.indexOf('|');
    const freeText = bar >= 0 ? raw.slice(bar + 1).trim() : '';
    const tokens = (bar >= 0 ? raw.slice(0, bar) : raw).split(/\s+/).filter(Boolean);

    const src = getQuoted(msg) || findMedia(msg, ['imageMessage', 'videoMessage', 'audioMessage', 'documentMessage', 'stickerMessage']);
    if (!src && !freeText) return reply(err('Reply to the message you want to forward, or add your own text after |\nExamples:\n.forward 923001234567\n.forward channel 1203...@newsletter\n.forward group https://chat.whatsapp.com/XXXX\n.forward channel 1203...@newsletter | Hello'));

    let hint = null, copy = false;
    const targets = [];
    const failed = [];
    for (const a of tokens) {
      const low = a.toLowerCase();
      if (KEYWORDS.has(low)) { hint = low; continue; }
      if (low === '-c' || low === 'copy') { copy = true; continue; }
      if (low === 'groups' || low === 'allgroups') {
        if (!isOwner) { failed.push(['groups', 'Owner only']); continue; }
        const all = await sock.groupFetchAllParticipating();
        Object.values(all).forEach(g => targets.push({ jid: g.id, label: g.subject }));
        continue;
      }
      try { targets.push(await resolveTarget(sock, a, hint, ctx)); }
      catch (e) { failed.push([a.slice(0, 28), e.message]); }
    }
    if (!targets.length && !failed.length) return reply(err('Provide at least one target (number, JID, group link or channel link)'));
    if (targets.length > 60) return reply(err('Too many targets (max 60 per command)'));

    const rows = failed.map(([k, v]) => [k, '❌ ' + v]);
    for (const t of targets) {
      try {
        if (freeText && !getQuoted(msg) && /^https?:\/\/\S+$/i.test(freeText)) await urlTo(sock, t.jid, freeText, { getMedia });
        else if (freeText && !getQuoted(msg)) await textTo(sock, t.jid, freeText);
        else await forwardTo(sock, t.jid, src, { copy, download });
        rows.push([t.label, '✅ Sent']);
      } catch (e) { rows.push([t.label, '❌ ' + (e.message || 'Failed')]); }
      if (targets.length > 1) await sleep(1300);
    }
    await reply(card('FORWARD', rows));
  }
};
