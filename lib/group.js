const { jidNum } = require('./utils');
const TTL = 60000;

async function getMeta(sock, jid, force = false) {
  sock.__gm = sock.__gm || new Map();
  const c = sock.__gm.get(jid);
  if (!force && c && Date.now() - c.t < TTL) return c.meta;
  const meta = await sock.groupMetadata(jid);
  sock.__gm.set(jid, { t: Date.now(), meta });
  return meta;
}
const invalidate = (sock, jid) => sock.__gm && sock.__gm.delete(jid);

const pIds = (p) => [p.id, p.lid, p.phoneNumber, p.jid].filter(Boolean).map(jidNum);
const botJids = (sock) => [sock.user?.id, sock.user?.lid].filter(Boolean);
const isBot = (sock, jid) => botJids(sock).map(jidNum).includes(jidNum(jid));

function isAdminOf(meta, jids) {
  const nums = jids.filter(Boolean).map(jidNum);
  return meta.participants.some(p => (p.admin === 'admin' || p.admin === 'superadmin') && pIds(p).some(n => nums.includes(n)));
}
// find a group member (participant object) by jid or number
function findMember(meta, jidOrNum) {
  const n = jidNum(jidOrNum);
  return meta.participants.find(p => pIds(p).includes(n)) || null;
}
const adminsOf = (meta) => meta.participants.filter(p => p.admin === 'admin' || p.admin === 'superadmin');

module.exports = { getMeta, invalidate, isAdminOf, findMember, adminsOf, isBot, botJids, pIds };
