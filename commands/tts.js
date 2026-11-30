const { err } = require('../lib/ui');
const http = require('../lib/http');
const sticker = require('../lib/sticker');
const { quotedText } = require('../lib/utils');
const OK = new Set(['en', 'ur', 'hi', 'ar', 'es', 'fr', 'de', 'tr', 'ru', 'zh', 'ja', 'ko', 'it', 'pt', 'id', 'bn', 'fa', 'pa', 'nl', 'th']);
// .tts Hello there   |   .tts ur آپ کیسے ہیں
module.exports = {
  name: 'tts', alias: ['say', 'speak'], category: 'INTERNET',
  run: async ({ sock, msg, from, args, reply, config }) => {
    let lang = 'en';
    const a = [...args];
    if (a.length > 1 && OK.has((a[0] || '').toLowerCase())) lang = a.shift().toLowerCase();
    const text = (a.join(' ') || quotedText(msg)).trim().slice(0, 200);
    if (!text) return reply(err(`Use: ${config.prefix}tts [lang] your text`));
    const { buffer } = await http.getBuffer(`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(text)}`, { max: 10 * 1024 * 1024, headers: { referer: 'https://translate.google.com/' } });
    let out = { audio: buffer, mimetype: 'audio/mpeg' };
    try {
      const ogg = await sticker.withTmp(buffer, 'mp3', 'ogg', (i, o) => ['-i', i, '-c:a', 'libopus', '-b:a', '32k', '-ac', '1', '-f', 'ogg', o]);
      out = { audio: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: true };
    } catch {}
    await sock.sendMessage(from, out, { quoted: msg });
  }
};
