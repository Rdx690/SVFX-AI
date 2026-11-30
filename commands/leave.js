module.exports = {
  name: 'leave', category: 'GROUP', group: true, owner: true,
  run: async ({ sock, from, reply }) => {
    await reply('👋 Bye bye!');
    await sock.groupLeave(from);
  }
};
