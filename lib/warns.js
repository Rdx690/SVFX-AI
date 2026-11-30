const fs = require('fs');
const path = require('path');
const settings = require('./settings');

const file = path.join(settings.dir, 'warns.json');
let data = {};
try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
const save = () => { try { fs.writeFileSync(file, JSON.stringify(data)); } catch {} };
const key = (number, group) => `${number}:${group}`;

module.exports = {
  add(number, group, user) { const k = key(number, group); data[k] = data[k] || {}; data[k][user] = (data[k][user] || 0) + 1; save(); return data[k][user]; },
  get: (number, group, user) => (data[key(number, group)] || {})[user] || 0,
  reset(number, group, user) { const k = key(number, group); if (!data[k]) return; if (user) delete data[k][user]; else delete data[k]; save(); },
  list: (number, group) => Object.entries(data[key(number, group)] || {}).sort((a, b) => b[1] - a[1])
};
