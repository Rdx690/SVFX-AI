const { card } = require('../lib/ui');
// restarts the Node process - only works if the host auto-restarts on exit (most hosting panels / pm2 / docker do)
module.exports = {
  name: 'restart', category: 'OWNER', owner: true,
  run: async ({ reply }) => {
    await reply(card('RESTART', [['Status', 'Restarting...'], ['Note', 'The host must be set to auto-restart the process, otherwise start it manually again']]));
    setTimeout(() => process.exit(0), 1200);
  }
};
