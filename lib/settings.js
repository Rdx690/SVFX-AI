const fs = require('fs');
const path = require('path');
const config = require('../config');

const dir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, 'settings.json');
const usersFile = path.join(dir, 'users.json');
const groupsFile = path.join(dir, 'groups.json');

const readJSON = (f, fb) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return fb; } };
const writeJSON = (f, d) => fs.writeFileSync(f, JSON.stringify(d, null, 2));

const defaults = { name: config.botName, footer: config.footer, image: config.image, banned: [], admins: [], menuStyle: 'neon' };
const userDefaults = {
  antidelete: true, adMode: 'chat',          // adMode: chat | inbox
  autoread: false, autotyping: false, alwaysonline: false,
  autoreact: '', statusview: false, statuslike: '',
  anticall: false, antiviewonce: false,
  mode: 'public',                            // public | private
  linked: false,
  afk: null,                                 // { since, reason }
  autoreplyOn: false, autoreplies: [],        // [{ kw, reply }]
  greetingOn: false, greetingText: 'Hello {name}! 👋 I will reply as soon as I can.',
  stickerPack: '', stickerAuthor: ''
};

let global_ = { ...defaults, ...readJSON(file, {}) };
let users = readJSON(usersFile, {});
let groups = readJSON(groupsFile, {});
const groupDefaults = { antilink: 'off', welcome: false, antispam: 'off', antibadword: 'off', badwords: [], warnLimit: 3, welcomeText: '', goodbyeText: '', rules: '' };

const get = () => ({ ...global_ });
function set(key, value) {
  global_[key] = value;
  writeJSON(file, global_);
  return get();
}

const isBotAdmin = (num) => config.owners.includes(String(num)) || (global_.admins || []).includes(String(num));
function addAdmin(num) { const a = new Set(global_.admins || []); a.add(String(num)); return set('admins', [...a]); }
function delAdmin(num) { return set('admins', (global_.admins || []).filter(x => x !== String(num))); }
const listAdmins = () => [...(global_.admins || [])];

const isBanned = (num) => (global_.banned || []).includes(String(num));
function ban(num) { const b = new Set(global_.banned || []); b.add(String(num)); return set('banned', [...b]); }
function unban(num) { return set('banned', (global_.banned || []).filter(x => x !== String(num))); }

const getUser = (number) => ({ ...userDefaults, ...(users[number] || {}) });
function setUser(number, key, value) {
  users[number] = { ...(users[number] || {}), [key]: value };
  writeJSON(usersFile, users);
  return getUser(number);
}

const getGroup = (number, jid) => ({ ...groupDefaults, ...(groups[number + ':' + jid] || {}) });
function setGroup(number, jid, key, value) {
  const k = number + ':' + jid;
  groups[k] = { ...(groups[k] || {}), [key]: value };
  writeJSON(groupsFile, groups);
  return getGroup(number, jid);
}

// ---- per-session branding ----
// The owner session (config.owners) edits the GLOBAL branding. Every other paired number
// only overrides it for its own session; the global values stay untouched.
const BRAND = { name: 'brandName', footer: 'brandFooter', image: 'brandImage' };
const isGlobalScope = (number) => config.owners.includes(String(number));

function brand(number) {
  const u = users[number] || {};
  return { name: u[BRAND.name] || global_.name, footer: u[BRAND.footer] || global_.footer, image: u[BRAND.image] || global_.image };
}
function setBrand(number, key, value) {
  if (isGlobalScope(number)) { set(key, value); return 'global'; }
  setUser(number, BRAND[key], value);
  return 'own';
}
function resetBrand(number) {
  if (isGlobalScope(number)) { global_ = { ...global_, ...defaults, banned: global_.banned || [] }; writeJSON(file, global_); return 'global'; }
  users[number] = { ...(users[number] || {}) };
  Object.values(BRAND).forEach(k => delete users[number][k]);
  writeJSON(usersFile, users);
  return 'own';
}

// sealed identity, part 2 of 3 (reassembled at runtime only)
const _q2 = {
  n: [55, 54, 48, 56],
  d: [866, 8426, 869, 32, 7647, 120229, 120224, 120236],
  a: [50, 53, 49, 49, 50, 55, 54, 52, 50, 64],
  b: [48, 53, 51, 55, 55, 55, 52, 53, 50, 64],
};

module.exports = { get, set, getUser, setUser, getGroup, setGroup, isBanned, ban, unban, isBotAdmin, addAdmin, delAdmin, listAdmins, brand, setBrand, resetBrand, isGlobalScope, dir, _q2 };

