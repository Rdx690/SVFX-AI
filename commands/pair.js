const { card, err } = require('../lib/ui');
const { normalizePhone } = require('../lib/utils');

// .pair 880171234567   (also accepts 0171234567)
module.exports = {
  name: 'pair', alias: ['getcode', 'code'], category: 'MAIN', once: true,
  run: async ({ sock, from, args, reply, startSession, config }) => {
    const number = normalizePhone(args.join(''));
    if (number.length < 10 || number.length > 15)
      return reply(card('PAIR', [['Use', `${config.prefix}pair 880171234567`], ['Note', 'Use the WhatsApp number with country code (017... also works)']]));

    // later events (code reset / expired / paired) are sent back to this chat
    const notify = (text) => sock.sendMessage(from, { text });
    const r = await startSession(number, false, { notify });

    if (r.status === 'code')
      return reply(card('PAIRING CODE', [['Number', '+' + number], ['Code', `*${r.code}*`], ['Valid for', `~${Math.max(1, Math.round((r.expiresIn || 150) / 60))} minutes`]]) +
        `\n\n1. Open WhatsApp on *+${number}* (this exact number)\n2. Linked devices › Link a device\n3. Choose *Link with phone number instead*\n4. Enter the code above` +
        `\n\nIf this chat gets a newer code, use the newest one only.`);
    if (r.status === 'paired') return reply(card('PAIR', [['Number', '+' + number], ['Status', '✅ Already paired']]));
    return reply(err(r.error || 'Could not generate a code, please try again'));
  }
};
