const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'github', alias: ['gh'], category: 'INTERNET',
  run: async ({ text, reply, config }) => {
    const u = text.trim().split(/\s+/)[0];
    if (!u) return reply(err(`Use: ${config.prefix}github username`));
    const d = await http.getJSON(`https://api.github.com/users/${encodeURIComponent(u)}`).catch(() => null);
    if (!d?.login) return reply(err('GitHub user not found'));
    const rows = [['User', d.login + (d.name ? ` (${d.name})` : '')], ['Repos', d.public_repos], ['Followers', d.followers], ['Following', d.following], ['Joined', String(d.created_at).slice(0, 10)], ['Link', d.html_url]];
    if (d.bio) rows.splice(1, 0, ['Bio', d.bio.slice(0, 150)]);
    if (d.location) rows.push(['Location', d.location]);
    await reply(card('GITHUB', rows), { image: d.avatar_url ? { url: d.avatar_url } : undefined });
  }
};
