const { card, err } = require('../lib/ui');
const http = require('../lib/http');
const { quotedText } = require('../lib/utils');
const LANGS = { urdu: 'ur', hindi: 'hi', english: 'en', arabic: 'ar', spanish: 'es', french: 'fr', german: 'de', turkish: 'tr', russian: 'ru', chinese: 'zh', japanese: 'ja', korean: 'ko', italian: 'it', portuguese: 'pt', indonesian: 'id', bengali: 'bn', persian: 'fa', punjabi: 'pa', dutch: 'nl', thai: 'th' };
// .translate ur Hello world   |   .translate hindi (reply to a message)
module.exports = {
  name: 'translate', alias: ['tr', 'trt'], category: 'INTERNET',
  run: async ({ msg, args, reply, config }) => {
    const first = (args[0] || '').toLowerCase();
    const to = LANGS[first] || (/^[a-z]{2}(-[a-z]{2})?$/.test(first) ? first : null);
    if (!to) return reply(err(`Use: ${config.prefix}translate ur Hello world\nor reply to a message: ${config.prefix}translate english`));
    const text = args.slice(1).join(' ') || quotedText(msg);
    if (!text) return reply(err('Provide text or reply to a message'));
    const d = await http.getJSON(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 450))}&langpair=Autodetect|${to}`).catch(() => null);
    const out = d?.responseData?.translatedText;
    if (!out || (d.responseStatus && Number(d.responseStatus) !== 200)) return reply(err(d?.responseDetails || 'Translation failed, try again'));
    await reply(card('TRANSLATE', [['To', to], ['Original', text.slice(0, 200)], ['Result', out]]));
  }
};
