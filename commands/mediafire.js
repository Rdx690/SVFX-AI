const { card, err } = require('../lib/ui');
const http = require('../lib/http');
const mf = require('../lib/mediafire');
const { extractUrl } = require('../lib/dlcmd');
const { quotedText } = require('../lib/utils');

const MAX = 100 * 1024 * 1024;
module.exports = {
  name: 'mediafire', alias: ['mf', 'mfdl'], category: 'DOWNLOAD',
  run: async ({ sock, msg, from, text, reply, config }) => {
    const url = extractUrl(text) || extractUrl(quotedText(msg));
    if (!url || !/mediafire\.com/i.test(url)) return reply(err(`Send a MediaFire link.\nExample: ${config.prefix}mediafire https://www.mediafire.com/file/xxxx/name.zip/file`));
    try { await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } }); } catch {}
    try {
      const f = await mf.resolve(url);
      const info = [['File', f.name], ...(f.size ? [['Size', f.size]] : [])];
      let buffer;
      try { buffer = (await http.getBuffer(f.direct, { max: MAX, timeout: 300000, headers: { referer: 'https://www.mediafire.com/' } })).buffer; }
      catch (e) {
        if (e.code === 'TOO_LARGE') {
          await reply(card('MEDIAFIRE', [...info, ['Note', 'Too large to send on WhatsApp (over 100 MB)'], ['Download', f.direct]]));
          return sock.sendMessage(from, { react: { text: '✅', key: msg.key } });
        }
        throw e;
      }
      if (/^\s*</.test(buffer.toString('utf8', 0, 20))) throw new Error('MediaFire returned a web page instead of the file (link expired?)');
      await sock.sendMessage(from, { document: buffer, mimetype: mf.mimeOf(f.name), fileName: f.name, caption: card('MEDIAFIRE', [...info, ['Sent size', (buffer.length / 1048576).toFixed(2) + ' MB']]) }, { quoted: msg });
      await sock.sendMessage(from, { react: { text: '✅', key: msg.key } });
    } catch (e) {
      console.log('  ! mediafire failed:', e.message);
      try { await sock.sendMessage(from, { react: { text: '❌', key: msg.key } }); } catch {}
      await reply(err(e.message));
    }
  }
};
