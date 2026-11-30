const fs = require('fs');
const path = require('path');
const settings = require('./settings');

const file = path.join(settings.dir, 'reminders.json');
const load = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return []; } };
const save = (a) => fs.writeFileSync(file, JSON.stringify(a, null, 2));
const timers = new Map();

function parseDuration(s) {
  let ms = 0, found = false;
  for (const m of String(s).toLowerCase().matchAll(/(\d+)\s*(d|h|m|s)/g)) {
    found = true;
    ms += Number(m[1]) * { d: 86400000, h: 3600000, m: 60000, s: 1000 }[m[2]];
  }
  return found ? ms : 0;
}

function remove(id) {
  clearTimeout(timers.get(id)); timers.delete(id);
  const a = load(); const n = a.filter(r => r.id !== id);
  if (n.length !== a.length) save(n);
}

function schedule(sock, r) {
  clearTimeout(timers.get(r.id));
  const delay = r.at - Date.now();
  const fire = async () => {
    remove(r.id);
    try { await sock.sendMessage(r.jid, { text: r.plain ? r.text : `⏰ *REMINDER*\n━━━━━━━━━━━━━━\n${r.text}` }); }
    catch (e) { console.log('  ! reminder failed:', e.message); }
  };
  if (delay <= 0) { if (-delay < 6 * 3600000) fire(); else remove(r.id); return; }
  timers.set(r.id, setTimeout(fire, Math.min(delay, 2147000000)));
}

function add(sock, number, jid, ms, text, opts = {}) {
  const r = { id: Math.random().toString(36).slice(2, 7), number, jid, at: Date.now() + ms, text, plain: !!opts.plain };
  const a = load(); a.push(r); save(a);
  schedule(sock, r);
  return r;
}
const list = (number) => load().filter(r => r.number === number).sort((a, b) => a.at - b.at);
const restore = (sock, number) => list(number).forEach(r => schedule(sock, r));

module.exports = { parseDuration, add, list, remove, restore };
