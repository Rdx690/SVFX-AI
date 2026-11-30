module.exports = {
  name: 'owner', alias: ['creator'], category: 'MAIN',
  run: async ({ sock, from, msg, config, settings }) => {
    const n = config.owners[0];
    const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:${settings.get().name} Owner\nTEL;type=CELL;type=VOICE;waid=${n}:+${n}\nEND:VCARD`;
    await sock.sendMessage(from, { contacts: { displayName: 'Owner', contacts: [{ vcard }] } }, { quoted: msg });
  }
};
