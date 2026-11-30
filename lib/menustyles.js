// Seven .menu render styles. Picked once (owner, via .cui) and shared by every paired session,
// because menu style lives in the GLOBAL settings, never per-user.
const sp = (s) => [...String(s)].join(' ');   // "GROUP" -> "G R O U P"

const STYLES = {
  1: {
    key: 'classic', label: 'Classic', desc: 'Boxed sections, the current look',
    head: (ctx) => `╭━━━━━━━━━━━━━━━━━━╮\n   ✦ *${ctx.name}* ✦\n╰━━━━━━━━━━━━━━━━━━╯\n` +
      `◈ *User* › ${ctx.tag}\n◈ *Prefix* › ${ctx.prefix}\n◈ *Commands* › ${ctx.total}\n◈ *Categories* › ${ctx.catCount}\n◈ *Uptime* › ${ctx.uptime}\n◈ *Time* › ${ctx.time}\n\n` +
      `Tip: ${ctx.prefix}menu <category>  e.g. ${ctx.prefix}menu sticker`,
    section: (cat, icon, cmds, p) => `╭─❰ ${icon} *${cat}* ❱\n` + cmds.map(n => `│ ⟡ ${p}${n}`).join('\n') + `\n╰───────────────❖`
  },
  2: {
    key: 'minimal', label: 'Minimal', desc: 'Plain text, no borders',
    head: (ctx) => `*${ctx.name}*\n${ctx.tag}  •  ${ctx.total} commands  •  ${ctx.catCount} categories  •  prefix ${ctx.prefix}\n${ctx.time}`,
    section: (cat, icon, cmds, p) => `*${cat}*\n` + cmds.map(n => ` •  ${p}${n}`).join('\n')
  },
  3: {
    key: 'boxed', label: 'Boxed', desc: 'One big double-line box',
    head: (ctx) => `╔═══════════════════╗\n║ ${ctx.name}\n╠═══════════════════╣\n║ User: ${ctx.tag}\n║ Commands: ${ctx.total}  •  Categories: ${ctx.catCount}\n║ Prefix: ${ctx.prefix}  •  ${ctx.time}\n╚═══════════════════╝`,
    section: (cat, icon, cmds, p) => `╔═ ${icon} ${cat} ═╗\n` + cmds.map(n => `║ ${p}${n}`).join('\n') + `\n╚═══════════════════╝`
  },
  4: {
    key: 'emoji', label: 'Emoji', desc: 'Heavy emoji bullets',
    head: (ctx) => `🤖✨ *${ctx.name}* ✨🤖\n\n👤 ${ctx.tag}\n📦 ${ctx.total} commands in ${ctx.catCount} categories\n⌨️ Prefix: ${ctx.prefix}\n🕐 ${ctx.time}`,
    section: (cat, icon, cmds, p) => `${icon} *${cat}*\n` + cmds.map(n => `🔹 ${p}${n}`).join('\n')
  },
  5: {
    key: 'compact', label: 'Compact', desc: 'One line per category',
    head: (ctx) => `*${ctx.name}* — ${ctx.total} commands, ${ctx.catCount} categories (prefix ${ctx.prefix})\n${ctx.tag} • ${ctx.time}`,
    section: (cat, icon, cmds, p) => `${icon} *${cat}:* ` + cmds.map(n => p + n).join(', ')
  },
  6: {
    key: 'neon', label: 'Neon', desc: 'Cyberpunk creator-studio interface',
    head: (ctx) => `╭━━━〔 ⚡ *${ctx.name}* ⚡ 〕━━━╮\n` +
      `┃ ◈ *NEON CREATOR GRID* • ${ctx.tag}\n` +
      `┃ ◈ ${ctx.total} COMMANDS  •  ${ctx.catCount} SECTORS\n` +
      `┃ ◈ PREFIX ${ctx.prefix}  •  UPTIME ${ctx.uptime}\n` +
      `┃ ◈ ${ctx.time}\n` +
      `╰━━━━━━━━━━━━━━━━━━━━━━╯`,
    section: (cat, icon, cmds, p) => `╭─╼ ${icon} *${cat}* ╾─╮\n` +
      cmds.map(n => `┃ ⚡ ${p}${n}`).join('\n') +
      `\n╰─╼ *ACCESS GRANTED* ╾─╯`
  },
  7: {
    key: 'elegant', label: 'Elegant', desc: 'Spaced-out headers, thin dividers',
    head: (ctx) => `∘─────────────────∘\n   ${sp(ctx.name)}\n∘─────────────────∘\n${ctx.tag}\n${ctx.total} commands  ·  ${ctx.catCount} categories  ·  ${ctx.prefix}\n${ctx.time}`,
    section: (cat, icon, cmds, p) => `∘───────────∘\n ${icon}  ${sp(cat)}\n∘───────────∘\n` + cmds.map(n => `  ⟡ ${p}${n}`).join('\n')
  }
};

const list = () => Object.entries(STYLES).map(([id, s]) => ({ id: Number(id), ...s }));
const byId = (id) => STYLES[id] || STYLES[1];
const byKey = (key) => list().find(s => s.key === key) || STYLES[1];

module.exports = { STYLES, list, byId, byKey };
