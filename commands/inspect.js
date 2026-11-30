const { card, err } = require('../lib/ui');
const { pickTargets, fmtDate, jidNum, normalizePhone } = require('../lib/utils');

const G_RE = /chat\.whatsapp\.com\/([A-Za-z0-9]{10,})/i;
const C_RE = /whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i;

// .inspect <group link | channel link | number | jid>  (or reply / @user / no argument)
module.exports = {
  name: 'inspect', alias: ['check', 'info'], category: 'TOOLS',
  run: async ({ sock, msg, args, text, from, isGroup, reply, config }) => {
    const tz = config.timezone;
    const input = (text || '').trim();
    const pic = async (j) => { try { return await sock.profilePictureUrl(j, 'image'); } catch { return null; } };

    // ---- group invite link ----
    let m = input.match(G_RE);
    if (m) {
      const g = await sock.groupGetInviteInfo(m[1]).catch(() => null);
      if (!g) return reply(err('Group link is invalid or expired'));
      const rows = [['Name', g.subject], ['ID', g.id], ['Members', g.size ?? 'Unknown'],
        ['Owner', g.owner ? '+' + jidNum(g.owner) : 'Unknown'], ['Created', g.creation ? fmtDate(g.creation, tz) : 'Unknown'],
        ['Chat', g.announce ? 'Admins only' : 'Everyone'], ['Approval', g.joinApprovalMode ? 'On' : 'Off']];
      if (g.desc) rows.push(['Desc', String(g.desc).slice(0, 300)]);
      const url = await pic(g.id);
      return reply(card('GROUP INSPECT', rows), { image: url ? { url } : undefined });
    }

    // ---- channel link / jid ----
    m = input.match(C_RE);
    if (m || /@newsletter$/.test(input)) {
      const c = await sock.newsletterMetadata(m ? 'invite' : 'jid', m ? m[1] : input).catch(() => null);
      if (!c) return reply(err('Channel not found'));
      const name = c.name || c.thread_metadata?.name?.text;
      const desc = c.description || c.thread_metadata?.description?.text;
      const subs = c.subscribers ?? c.subscribers_count ?? c.thread_metadata?.subscribers_count;
      const created = c.creation_time || c.thread_metadata?.creation_time;
      const rows = [['Name', name || 'Unknown'], ['ID', c.id], ['Followers', subs ?? 'Unknown'],
        ['Verified', (c.verification || c.thread_metadata?.verification) === 'VERIFIED' ? 'Yes' : 'No']];
      if (created) rows.push(['Created', fmtDate(created, tz)]);
      if (desc) rows.push(['Desc', String(desc).slice(0, 300)]);
      return reply(card('CHANNEL INSPECT', rows));
    }

    // ---- group jid ----
    if (/@g\.us$/.test(input) || (!input && isGroup && !pickTargets(msg, args).length)) {
      const gj = /@g\.us$/.test(input) ? input : from;
      const g = await sock.groupMetadata(gj).catch(() => null);
      if (!g) return reply(err('Could not fetch group info (the bot must be in that group)'));
      const url = await pic(gj);
      const rows = [['Name', g.subject], ['ID', g.id], ['Members', g.participants.length],
        ['Admins', g.participants.filter(p => p.admin).length], ['Created', g.creation ? fmtDate(g.creation, tz) : 'Unknown']];
      if (g.desc) rows.push(['Desc', String(g.desc).slice(0, 300)]);
      return reply(card('GROUP INSPECT', rows), { image: url ? { url } : undefined });
    }

    // ---- user: jid / number / reply / mention / current chat ----
    let jid;
    const digits = normalizePhone(input);
    if (/@(s\.whatsapp\.net|lid)$/.test(input)) jid = input;
    else if (digits.length >= 7 && digits.length <= 15) jid = digits + '@s.whatsapp.net';
    else {
      const t = pickTargets(msg, []);
      jid = t[0] || (!isGroup ? from : null);
    }
    if (!jid) return reply(err('Provide a number / JID / link, or reply to a user'));

    let exists = true, realJid = jid;
    if (jid.endsWith('@s.whatsapp.net')) {
      const r = await sock.onWhatsApp(jidNum(jid)).catch(() => null);
      const x = Array.isArray(r) ? r[0] : null;
      if (x && x.exists === false) return reply(err(`+${jidNum(jid)} is not on WhatsApp`));
      if (x?.jid) realJid = x.jid;
      exists = !!x;
    }
    let about, setAt;
    try {
      const r = await sock.fetchStatus(realJid);
      const st = Array.isArray(r) ? r[0]?.status : r?.status;
      about = typeof st === 'string' ? st : st?.status;
      setAt = typeof st === 'object' ? st?.setAt : undefined;
    } catch {}
    let biz = null;
    try { biz = await sock.getBusinessProfile(realJid); } catch {}
    const url = await pic(realJid);

    const rows = [['Number', '+' + jidNum(jid)], ['JID', realJid], ['On WhatsApp', exists ? 'Yes' : 'Unknown'],
      ['About', about ? about : 'Hidden / empty']];
    if (setAt && !isNaN(new Date(setAt))) rows.push(['About set', fmtDate(Math.floor(new Date(setAt).getTime() / 1000), tz)]);
    rows.push(['DP', url ? 'Available' : 'None / private']);
    rows.push(['Account', biz ? 'Business' : 'Personal']);
    if (biz?.description) rows.push(['Biz desc', String(biz.description).slice(0, 200)]);
    if (biz?.email) rows.push(['Email', biz.email]);
    if (biz?.website?.length) rows.push(['Website', [].concat(biz.website)[0]]);
    await reply(card('INSPECT', rows), { image: url ? { url } : undefined });
  }
};
