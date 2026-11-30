const { card, err } = require('./ui');
const { getMedia } = require('./multidown');
const { quotedText } = require('./utils');
const { sendFiles } = require('./send');

const extractUrl = (t) => {
  const m = String(t || '').match(/https?:\/\/[^\s<>"']+/i);
  return m ? m[0].replace(/[)\],.]+$/, '') : null;
};
const react = async (sock, msg, emoji) => {
  try { await sock.sendMessage(msg.key.remoteJid, { react: { text: emoji, key: msg.key } }); } catch {}
};

async function sendResult(ctx, r, title) {
  const { sock, from, msg, settings } = ctx;
  const rows = [];
  if (r.title) rows.push(['Title', r.title.replace(/\s+/g, ' ').slice(0, 150)]);
  if (r.author) rows.push(['By', r.author.slice(0, 60)]);
  const cap = `${card(title, rows)}\n\n${settings.get().footer}`;
  const q = { quoted: msg };
  await sendFiles(sock, from, r.files, cap, msg);
  for (const l of r.links) await sock.sendMessage(from, { text: `📎 This file is too large to send on WhatsApp. Download it here:\n${l}` }, q);
}

// Builds a downloader command that fetches everything from the multidown API
module.exports = ({ name, alias = [], title, hosts = null, example, want = 'auto' }) => ({
  name, alias, category: 'DOWNLOAD',
  run: async (ctx) => {
    const { args, msg, reply, sock, config } = ctx;
    const a = [...args];
    let w = want;
    if (a[0] && /^(audio|mp3|song|music)$/i.test(a[0])) { w = 'audio'; a.shift(); }
    const url = extractUrl(a.join(' ')) || extractUrl(quotedText(msg));
    if (!url) return reply(err(`Send a link or reply to one.\nExample: ${config.prefix}${name} ${example}`));
    if (hosts && !hosts.test(url)) return reply(err(`That does not look like a ${title.toLowerCase()} link`));

    await react(sock, msg, '⏳');
    try {
      const r = await getMedia(url, { want: w });
      await sendResult(ctx, r, title);
      await react(sock, msg, '✅');
    } catch (e) {
      console.log(`  ! ${name} failed:`, e.message);
      await react(sock, msg, '❌');
      await reply(err(e.message));
    }
  }
});
module.exports.extractUrl = extractUrl;
