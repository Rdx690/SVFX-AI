const { card, err } = require('../lib/ui');
const http = require('../lib/http');
// .quran 1       -> whole surah info + first few ayat (Arabic + Urdu)
// .quran 1:1     -> one ayah, Arabic + Urdu
module.exports = {
  name: 'quran', alias: ['surah', 'ayah'], category: 'INTERNET',
  run: async ({ text, reply, config }) => {
    const m = text.trim().match(/^(\d{1,3})(?::(\d{1,3}))?$/);
    if (!m) return reply(err(`Use: ${config.prefix}quran 36       (surah)\n${config.prefix}quran 2:255    (surah:ayah, e.g. Ayatul Kursi)`));
    const surah = +m[1], ayah = m[2] ? +m[2] : null;
    if (surah < 1 || surah > 114) return reply(err('Surah number must be between 1 and 114'));

    if (ayah) {
      const [ar, ur] = await Promise.all([
        http.getJSON(`https://api.alquran.cloud/v1/ayah/${surah}:${ayah}`).catch(() => null),
        http.getJSON(`https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/ur.jalandhry`).catch(() => null)
      ]);
      const a = ar?.data, u = ur?.data;
      if (!a) return reply(err('Ayah not found. Check the surah:ayah numbers'));
      return reply(card(`${a.surah?.englishName || 'SURAH'} ${surah}:${ayah}`, [a.text, ...(u?.text ? ['— Urdu —', u.text] : [])]));
    }

    const r = await http.getJSON(`https://api.alquran.cloud/v1/surah/${surah}`).catch(() => null);
    const s = r?.data;
    if (!s) return reply(err('Could not load that surah'));
    await reply(card(`SURAH ${surah}`, [['Name', `${s.name}  (${s.englishName} — ${s.englishNameTranslation})`], ['Revelation', s.revelationType], ['Ayahs', s.numberOfAyahs],
      ['Read one ayah', `${config.prefix}quran ${surah}:1`]]));
  }
};
