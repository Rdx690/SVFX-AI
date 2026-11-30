const { card, err } = require('../lib/ui');
const { getQuoted, getType, unwrap, MEDIA } = require('../lib/utils');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// .send <text>  (or reply to media)  ->  sent to every paired user (owner only)
module.exports = {
  name: 'send', category: 'OWNER', owner: true,
  run: async ({ sock, msg, from, args, number, getPairedNumbers, download, reply }) => {
    const noQuote = { quote: false };
    const text = args.join(' ');
    let content = null;

    const q = getQuoted(msg);
    const own = unwrap(msg.message);
    const src = q ? { m: q, msg: unwrap(q.message) } : (MEDIA.has(getType(own)) ? { m: msg, msg: own } : null);
    const type = src && getType(src.msg);

    if (src && MEDIA.has(type)) {
      const buf = await download(src.m);
      const c = src.msg[type];
      const cap = text || (src.m === msg ? '' : c.caption) || '';
      if (type === 'imageMessage') content = { image: buf, caption: cap };
      else if (type === 'videoMessage') content = { video: buf, caption: cap };
      else if (type === 'audioMessage') content = { audio: buf, mimetype: c.mimetype || 'audio/ogg; codecs=opus', ptt: !!c.ptt };
      else if (type === 'stickerMessage') content = { sticker: buf };
      else content = { document: buf, mimetype: c.mimetype, fileName: c.fileName || 'file', caption: cap };
    } else {
      const t = text || (q && (unwrap(q.message).conversation || unwrap(q.message).extendedTextMessage?.text)) || '';
      if (t) content = { text: t };
    }

    if (!content) return reply(err('Type a text or reply to media'), noQuote);

    const targets = getPairedNumbers().filter(n => n !== number);
    if (!targets.length) return reply(err('No paired users found'), noQuote);

    let ok = 0; const failed = [];
    for (const n of targets) {
      try { await sock.sendMessage(n + '@s.whatsapp.net', content); ok++; }
      catch (e) { failed.push(n); console.log(`  ! send to ${n} failed: ${e.message}`); }
      await sleep(1500);
    }
    const rows = [['Sent', `${ok}/${targets.length}`]];
    if (failed.length) rows.push(['Failed', failed.join(', ')]);
    await reply(card('SEND DONE', rows), noQuote);
  }
};
