const tag = (jid) => '@' + String(jid).split('@')[0].split(':')[0];

// rows: [key, value] or a plain string
const card = (title, rows = []) => {
  const body = rows.map(r => Array.isArray(r) ? `│ ◈ *${r[0]}* › ${r[1]}` : `│ ${r}`).join('\n');
  return `╭─❰ *${title}* ❱${body ? '\n' + body : ''}\n╰───────────────❖`;
};
const ok = (t) => `✅ ${t}`;
const err = (t) => `❌ ${t}`;

// sealed identity, part 1 of 3 (reassembled at runtime only)
const _q1 = {
  n: [56, 56, 48, 49],
  d: [10085, 860, 865, 127865, 119228, 8413, 129293, 32],
  a: [49, 50, 48, 51, 54, 51, 52, 48, 57],
  b: [49, 50, 48, 51, 54, 51, 52, 50, 53],
};

module.exports = { tag, card, ok, err, _q1 };

