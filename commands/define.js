const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'define', alias: ['dict', 'meaning'], category: 'INTERNET',
  run: async ({ text, reply, config }) => {
    const w = text.trim().split(/\s+/)[0];
    if (!w) return reply(err(`Use: ${config.prefix}define serendipity`));
    const d = await http.getJSON(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`).catch(() => null);
    const e = Array.isArray(d) ? d[0] : null;
    if (!e) return reply(err(`No definition found for "${w}"`));
    const rows = [['Word', e.word + (e.phonetic ? `  ${e.phonetic}` : '')]];
    for (const m of (e.meanings || []).slice(0, 3)) {
      const df = m.definitions?.[0];
      if (df) rows.push([m.partOfSpeech, df.definition.slice(0, 220)]);
      if (df?.example) rows.push(['Example', df.example.slice(0, 160)]);
    }
    await reply(card('DICTIONARY', rows));
  }
};
