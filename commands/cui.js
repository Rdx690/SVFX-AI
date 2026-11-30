const { card, ok, err } = require('../lib/ui');
const { tag } = require('../lib/ui');
const menuStyles = require('../lib/menustyles');

// .cui                 -> list the 7 menu UI styles
// .cui preview <1-7>    -> preview a style without applying it
// .cui <1-7>            -> apply that style GLOBALLY (every paired user's .menu changes)
module.exports = {
  name: 'cui', alias: ['menustyle', 'setmenuui'], category: 'OWNER', owner: true,
  run: async ({ sock, from, args, reply, settings, config, senderJid }) => {
    const sub = (args[0] || '').toLowerCase();
    const preview = sub === 'preview';
    const pick = parseInt(preview ? args[1] : args[0], 10);
    const current = settings.get().menuStyle || 1;

    if (!pick || !menuStyles.STYLES[pick]) {
      const rows = menuStyles.list().map(s => [`${s.id}${s.id === current ? ' (current)' : ''}. ${s.label}`, s.desc]);
      return reply(card('MENU UI STYLES', rows) +
        `\n\n${config.prefix}cui preview <1-7>  — see a style first\n${config.prefix}cui <1-7>  — apply it for EVERY paired user`);
    }

    const style = menuStyles.byId(pick);
    const ctx = { name: settings.get().name, tag: tag(senderJid), prefix: config.prefix, total: 0, catCount: 0,
      uptime: '0h 0m', time: new Date().toLocaleString('en-GB', { timeZone: config.timezone || 'Asia/Dhaka', hour12: true }) };
    const sampleCmds = ['menu', 'alive', 'ping', 'pair'];
    const demo = style.head(ctx) + '\n\n' + style.section('MAIN', '🏠', sampleCmds, config.prefix);

    if (preview) {
      return reply(card('PREVIEW — NOT SAVED', [`Style ${pick}: ${style.label} — ${style.desc}`]) + '\n\n' + demo +
        `\n\nLike it? Use ${config.prefix}cui ${pick} to apply it for everyone.`);
    }

    settings.set('menuStyle', pick);
    await reply(card('MENU UI CHANGED', [['Style', `${pick}. ${style.label}`], ['Applies to', 'Every paired user, from now on']]) + '\n\n' + demo);
  }
};
