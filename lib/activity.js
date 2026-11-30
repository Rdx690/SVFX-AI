const fs = require('fs');
const path = require('path');
const settings = require('./settings');

// message counters per group member (for .top)
const file = path.join(settings.dir, 'activity.json');
let data = {};
try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
let dirty = false;
const timer = setInterval(() => { if (dirty) { try { fs.writeFileSync(file, JSON.stringify(data)); dirty = false; } catch {} } }, 20000);
if (timer.unref) timer.unref();
const key = (number, group) => `${number}:${group}`;

module.exports = {
  record(number, group, user) { if (!user) return; const k = key(number, group); data[k] = data[k] || {}; data[k][user] = (data[k][user] || 0) + 1; dirty = true; },
  top: (number, group, n = 10) => Object.entries(data[key(number, group)] || {}).sort((a, b) => b[1] - a[1]).slice(0, n),
  total: (number, group) => Object.values(data[key(number, group)] || {}).reduce((a, b) => a + b, 0),
  reset(number, group) { delete data[key(number, group)]; dirty = true; }
};
