const { card, err } = require('../lib/ui');
const ZONES = { pk: 'Asia/Karachi', pakistan: 'Asia/Karachi', karachi: 'Asia/Karachi', lahore: 'Asia/Karachi', india: 'Asia/Kolkata', delhi: 'Asia/Kolkata', dubai: 'Asia/Dubai', uae: 'Asia/Dubai', saudi: 'Asia/Riyadh', riyadh: 'Asia/Riyadh', uk: 'Europe/London', london: 'Europe/London', germany: 'Europe/Berlin', berlin: 'Europe/Berlin', turkey: 'Europe/Istanbul', istanbul: 'Europe/Istanbul', moscow: 'Europe/Moscow', usa: 'America/New_York', ny: 'America/New_York', newyork: 'America/New_York', la: 'America/Los_Angeles', chicago: 'America/Chicago', toronto: 'America/Toronto', tokyo: 'Asia/Tokyo', japan: 'Asia/Tokyo', china: 'Asia/Shanghai', beijing: 'Asia/Shanghai', singapore: 'Asia/Singapore', dhaka: 'Asia/Dhaka', bangladesh: 'Asia/Dhaka', sydney: 'Australia/Sydney', cairo: 'Africa/Cairo', utc: 'UTC' };
module.exports = {
  name: 'time', alias: ['clock', 'date'], category: 'INTERNET',
  run: async ({ text, reply, config }) => {
    const q = text.trim();
    const tz = !q ? (config.timezone || 'Asia/Dhaka') : (ZONES[q.toLowerCase().replace(/\s+/g, '')] || q);
    let t, d;
    try {
      t = new Date().toLocaleTimeString('en-GB', { timeZone: tz, hour12: true });
      d = new Date().toLocaleDateString('en-GB', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    } catch { return reply(err(`Unknown place. Try: ${config.prefix}time dubai  or  ${config.prefix}time Asia/Tokyo`)); }
    await reply(card('TIME', [['Zone', tz], ['Time', t], ['Date', d]]));
  }
};
