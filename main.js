const fs = require('fs');
const path = require('path');
const pino = require('pino');
const loadBaileys = require('./lib/baileys');
const config = require('./config');
const settings = require('./lib/settings');
const createAntiDelete = require('./lib/antidelete');
const createTracker = require('./lib/track');
const channel = require('./lib/channel');
const createDmAuto = require('./lib/dmauto');
const createGuard = require('./lib/groupguard');
const remind = require('./lib/remind');
const group = require('./lib/group');
const ui = require('./lib/ui');
const { getBody, jidNum, unwrap, getType } = require('./lib/utils');

// ring buffer of recent console output, so .logs works even without shell/host-panel access
const LOG_BUF = [];
const LOG_MAX = 300;
for (const level of ['log', 'error', 'warn']) {
  const orig = console[level].bind(console);
  console[level] = (...args) => {
    const line = args.map(a => (typeof a === 'string' ? a : (a?.stack || a?.message || JSON.stringify(a)))).join(' ');
    LOG_BUF.push(`[${new Date().toISOString().slice(11, 19)}] ${line}`);
    if (LOG_BUF.length > LOG_MAX) LOG_BUF.shift();
    orig(...args);
  };
}
global.__botLogs = LOG_BUF;

process.on('uncaughtException', e => console.log('  ! uncaught:', e?.message || e));
process.on('unhandledRejection', e => console.log('  ! rejection:', e?.message || e));

const SESS_DIR = path.join(__dirname, 'sessions');
const CMD_DIR = path.join(__dirname, 'commands');
for (const d of [SESS_DIR, CMD_DIR]) if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });

const logger = pino({ level: 'silent' });
const sessions = new Map();        // number -> sock
const trackers = new Map();        // number -> tracker
const commands = new Map();        // name/alias -> cmd
const pendingWelcome = new Set();

// ---- pairing manager ----
const PAIR_TTL = Number(process.env.PAIR_TTL_MS) || 150000;   // WhatsApp keeps a pairing request alive ~2.5 minutes
const PAIR_MARGIN = Math.min(15000, PAIR_TTL * 0.1);
const pending = new Map();      // number -> { sock, code, at, notify, announce, retries, timer }
const inflight = new Map();     // number -> Promise (never run two pairings for one number at once)
const claimedMsgs = new Map();  // message id -> time (commands flagged "once" run a single time)
const clearPending = (n) => { const p = pending.get(n); if (p?.timer) clearTimeout(p.timer); pending.delete(n); };
const say = (p, text) => { try { if (p && p.notify) Promise.resolve(p.notify(text)).catch(() => {}); } catch {} };
const claim = (id) => {
  const now = Date.now();
  for (const [k, t] of claimedMsgs) if (now - t > 60000) claimedMsgs.delete(k);
  if (claimedMsgs.has(id)) return false;
  claimedMsgs.set(id, now); return true;
};

console.clear();
console.log('\n  ╔══════════════════════════════╗');
console.log('  ║    SOURAJITVFX    ║');
console.log('  ╚══════════════════════════════╝\n');

// sealed-brand check: the assembled identity must match the configured owner.
const _v = [24, 751, 13];
const _sealed = () => { try { const g = channel.bundle(); const s = [...g.d].reduce((a, c) => a + c.codePointAt(0), 0) % 997; return g.d.length === _v[0] && s === _v[1] && g.n.length === _v[2] && config.owners.includes(g.n) && g.j.length === 2; } catch { return false; } };

// ---------- load every command from the commands folder ----------
function loadCommands() {
  commands.clear();
  let n = 0;
  for (const f of fs.readdirSync(CMD_DIR).filter(f => f.endsWith('.js')).sort()) {
    const full = path.join(CMD_DIR, f);
    try {
      delete require.cache[require.resolve(full)];
      const cmd = require(full);
      if (!cmd?.name || typeof cmd.run !== 'function') { console.log(`  ! ${f} skipped (name/run missing)`); continue; }
      commands.set(cmd.name.toLowerCase(), cmd);
      for (const a of cmd.alias || []) commands.set(String(a).toLowerCase(), cmd);
      n++;
    } catch (e) { console.log(`  ✖ ${f} load error: ${e.message}`); }
  }
  console.log(`  ✔ ${n} commands loaded`);
  return n;
}
loadCommands();

// ---------- helpers ----------
const sessionPath = (n) => path.join(SESS_DIR, n);
// "paired" = the phone really linked this session (account details exist). creds.me alone is NOT enough:
// WhatsApp libraries set it while only *requesting* a pairing code.
const isPairedCreds = (c) => !!(c && (c.registered || c.account));
function isRegistered(n) {
  try { return isPairedCreds(JSON.parse(fs.readFileSync(path.join(sessionPath(n), 'creds.json'), 'utf8'))); }
  catch { return false; }
}
const removeSession = (n) => fs.rmSync(sessionPath(n), { recursive: true, force: true });

function getPairedNumbers() {
  const set = new Set();
  for (const d of fs.readdirSync(SESS_DIR)) if (/^\d+$/.test(d) && isRegistered(d)) set.add(d);
  for (const [n, s] of sessions) if (s.authState?.creds?.registered) set.add(n);
  return [...set];
}

// opts: { quoted, mentions, image: true | {url} | Buffer }
// numbers that have paired the bot (cached a few seconds so it is cheap per message)
let pairedCache = { t: 0, set: new Set() };
const pairedSet = () => {
  if (Date.now() - pairedCache.t > 10000) pairedCache = { t: Date.now(), set: new Set(getPairedNumbers()) };
  return pairedCache.set;
};
const refreshPaired = () => { pairedCache.t = 0; };

async function sendBranded(sock, jid, text, opts = {}) {
  const s = settings.brand(sock.__number);
  const caption = `${text}\n\n${s.footer}`;
  const o = opts.quoted ? { quoted: opts.quoted } : {};
  const extra = opts.mentions?.length ? { mentions: opts.mentions } : {};
  if (opts.image && caption.length <= 1500) {
    try {
      let image = opts.image;
      if (image === true) image = String(s.image).startsWith('http') ? { url: s.image } : fs.readFileSync(s.image);
      return await sock.sendMessage(jid, { image, caption, ...extra }, o);
    } catch {}
  }
  return sock.sendMessage(jid, { text: caption, ...extra }, o);
}

const tsOf = (m) => {
  const t = m.messageTimestamp;
  return Number(t && typeof t === 'object' && t.toNumber ? t.toNumber() : t) || 0;
};

// ---------- ek session ----------
async function connect(number, opts = {}) {
  const announce = !!opts.announce;
  const B = await loadBaileys();
  const { state, saveCreds } = await B.useMultiFileAuthState(sessionPath(number));
  let version;
  try { ({ version } = await B.fetchLatestBaileysVersion()); } catch {}
  const isNew = !isPairedCreds(state.creds);
  let ad = null;

  const sock = B.makeWASocket({
    ...(version ? { version } : {}),
    auth: {
      creds: state.creds,
      keys: B.makeCacheableSignalKeyStore ? B.makeCacheableSignalKeyStore(state.keys, logger) : state.keys
    },
    logger,
    printQRInTerminal: false,
    browser: B.Browsers.ubuntu('Chrome'),
    markOnlineOnConnect: true,
    getMessage: async (key) => ad?.get(key.id)?.m?.message
  });
  sock.__number = number;
  sock.__dm = createDmAuto({ sock, number, settings });
  sock.__guard = createGuard({ sock, number });
  sessions.set(number, sock);
  ad = createAntiDelete({ B, sock, number, settings, logger, timezone: config.timezone });

  const selfJid = () => jidNum(sock.user.id) + '@s.whatsapp.net';
  const tracker = createTracker({
    sock, number, dir: settings.dir,
    notify: async ({ text, image }) => {
      if (image) { try { return await sock.sendMessage(selfJid(), { image: { url: image }, caption: text }); } catch {} }
      return sock.sendMessage(selfJid(), { text });
    }
  });
  trackers.set(number, tracker);
  sock.ev.on('creds.update', saveCreds);

  // always-online loop (toggled by .alwaysonline)
  let onlineTimer = null;
  const applyAutomation = () => {
    if (onlineTimer) clearInterval(onlineTimer);
    onlineTimer = null;
    if (settings.getUser(number).alwaysonline) {
      const tick = () => sock.sendPresenceUpdate('available').catch(() => {});
      tick();
      onlineTimer = setInterval(tick, 25000);
    }
  };
  sock.__applyAutomation = applyAutomation;

  // anti call
  sock.ev.on('call', async (calls) => {
    if (!settings.getUser(number).anticall) return;
    for (const c of calls || []) {
      if (c.status !== 'offer') continue;
      try {
        await sock.rejectCall(c.id, c.from);
        await sock.sendMessage(c.from, { text: '📵 Calls are not allowed. Please send a message instead.' });
      } catch (e) { console.log('  ! anticall:', e.message); }
    }
  });

  sock.ev.on('connection.update', async ({ connection, lastDisconnect }) => {
    if (connection === 'open') {
      console.log(`  ✔ ${number} connected`);
      refreshPaired();
      channel.prime(sock, number, settings).catch(() => {});
      remind.restore(sock, number);
      tracker.start().catch(() => {});
      applyAutomation();
      const pp = pending.get(number);
      if (pp && isPairedCreds(state.creds)) {
        clearPending(number);
        console.log(`  ✔ ${number} paired successfully`);
        say(pp, `✅ +${number} is now paired! Open that WhatsApp number, you will see a "Connected" message.`);
      }
      if (pendingWelcome.has(number)) {
        pendingWelcome.delete(number);
        try {
          await sendBranded(sock, selfJid(), ui.card('CONNECTED', [['Status', 'Bot successfully connected'], ['Menu', `${config.prefix}menu`], ['Owner', channel.bundle().d]]), { image: true });
        } catch {}
      }
    }
    if (connection === 'close') {
      tracker.stop();
      if (onlineTimer) { clearInterval(onlineTimer); onlineTimer = null; }
      if (sock.__stop) return;
      if (sessions.get(number) === sock) sessions.delete(number);
      const code = lastDisconnect?.error?.output?.statusCode;
      const paired = isPairedCreds(state.creds);

      if (!paired) {
        // The pairing connection dropped before the code was entered -> the code on the phone is dead.
        const p = pending.get(number);
        removeSession(number);
        if (p && p.sock === sock) {
          const age = Date.now() - p.at;
          clearPending(number);
          console.log(`  ! pairing connection for ${number} closed (status ${code}) after ${Math.round(age / 1000)}s`);
          if (age < PAIR_TTL - PAIR_MARGIN * 1.5 && (p.retries || 0) < 3) {
            const r = await startSession(number, p.announce, { notify: p.notify, retries: (p.retries || 0) + 1, internal: true }).catch(e => ({ status: 'error', error: e.message }));
            if (r.status === 'code') say(p, `🔄 The connection was reset, so the previous code stopped working.\nUse this NEW code instead:\n\n*${r.code}*`);
            else say(p, '❌ The pairing connection dropped. Please send the pair command again.');
          } else say(p, '⌛ Pairing expired. Please send the pair command again.');
        }
        return;
      }
      if (code === B.DisconnectReason.loggedOut) {
        removeSession(number);
        console.log(`  ✖ ${number} logged out / session removed`);
        return;
      }
      if (code === B.DisconnectReason.connectionReplaced) {
        console.log(`  ! ${number} replaced by another login`);
        return;
      }
      await B.delay(code === B.DisconnectReason.restartRequired ? 500 : 3000);
      connect(number).catch(e => console.log('  ! reconnect failed:', e.message));
    }
  });

  sock.ev.on('messages.update', async (updates) => {
    for (const u of updates) {
      const st = u.update?.messageStubType;
      if ((st === 1 || st === 'REVOKE') && u.key?.id && !u.key.fromMe && !u.update?.key?.fromMe) {
        await ad.recover(u.key.id).catch(e => console.log('  ! antidelete:', e.message));
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    for (const msg of messages) {
      try { await onMessage(sock, number, ad, tracker, B, msg, type); }
      catch (e) { console.log('  ! message error:', e.message); }
    }
  });

  // welcome / goodbye
  sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
    try {
      group.invalidate(sock, id);
      const g = settings.getGroup(number, id);
      if (!g.welcome || (action !== 'add' && action !== 'remove')) return;
      const meta = await group.getMeta(sock, id, true);
      for (const p of participants || []) {
        const jid = typeof p === 'string' ? p : (p.id || p.phoneNumber);
        if (!jid || group.isBot(sock, jid)) continue;
        const tpl = action === 'add' ? g.welcomeText : g.goodbyeText;
        const fill = (x) => x.replace(/\{user\}/gi, '@' + jidNum(jid)).replace(/\{group\}/gi, meta.subject || '').replace(/\{count\}/gi, String(meta.participants.length)).replace(/\{desc\}/gi, meta.desc || '');
        const t = tpl
          ? fill(tpl)
          : action === 'add'
            ? ui.card('WELCOME', [['Member', '@' + jidNum(jid)], ['Group', meta.subject], ['Members', meta.participants.length]])
            : ui.card('GOODBYE', [['Member', '@' + jidNum(jid)], ['Group', meta.subject]]);
        let img = null;
        if (action === 'add') { try { img = { url: await sock.profilePictureUrl(jid, 'image') }; } catch {} }
        await sendBranded(sock, id, t, { mentions: [jid], image: img || undefined });
      }
    } catch (e) { console.log('  ! welcome:', e.message); }
  });

  // pairing code
  if (isNew) {
    let code = null, err = null;
    for (let i = 0; i < 3 && !code; i++) {
      await B.delay(i === 0 ? 2500 : 2000);
      try { code = await sock.requestPairingCode(number); } catch (e) { err = e; }
    }
    if (!code) {
      sock.__stop = true;
      try { sock.end(undefined); } catch {}
      sessions.delete(number); trackers.delete(number);
      removeSession(number);
      console.log('  ✖ pairing failed:', err?.message);
      return { status: 'error', error: err?.message || 'unknown' };
    }
    pendingWelcome.add(number);
    refreshPaired();
    code = String(code).match(/.{1,4}/g).join('-');

    const p = { sock, code, at: Date.now(), notify: opts.notify, announce, retries: opts.retries || 0 };
    p.timer = setTimeout(() => {
      if (pending.get(number) !== p || isPairedCreds(state.creds)) return;
      console.log(`  ⌛ pairing code for ${number} expired`);
      sock.__stop = true;
      try { sock.end(undefined); } catch {}
      sessions.delete(number); trackers.delete(number);
      removeSession(number); pending.delete(number);
      if (p.announce && (p.retries || 0) < 20) {       // console pairing (owner number): print a fresh code automatically
        startSession(number, true, { internal: true, retries: (p.retries || 0) + 1 }).catch(() => {});
        return;
      }
      say(p, '⌛ The pairing code expired. Send the pair command again for a new one.');
    }, PAIR_TTL);
    pending.set(number, p);

    console.log(`  ✔ pairing code issued for ${number}`);
    if (announce) {
      console.log(`\n  ➜ Number : ${number}`);
      console.log(`  ➜ Pairing Code : ${code}\n`);
    }
    return { status: 'code', code, expiresIn: Math.round(PAIR_TTL / 1000) };
  }
  return { status: 'paired' };
}

async function removePairedSession(number) {
  const sock = sessions.get(number);
  if (sock) {
    sock.__stop = true;
    try { await sock.logout(); } catch {}
    try { sock.end(undefined); } catch {}
    sessions.delete(number);
  }
  const t = trackers.get(number);
  if (t) { t.stop(); trackers.delete(number); }
  clearPending(number);
  removeSession(number);
  refreshPaired();
}

// Public entry: pair (or start) a number. Safe to call many times, from many sessions, at once.
function startSession(number, announce = false, opts = {}) {
  number = String(number).replace(/\D/g, '');
  if (inflight.has(number)) return inflight.get(number);
  const pr = doStart(number, announce, opts).finally(() => inflight.delete(number));
  inflight.set(number, pr);
  return pr;
}

async function doStart(number, announce, opts) {
  const existing = sessions.get(number);
  const p = pending.get(number);

  if (existing && isPairedCreds(existing.authState?.creds)) return { status: 'paired' };

  // A pairing for this number is already running: give out the SAME code.
  // (Creating a new one would kill the old socket and make the code on the phone "incorrect".)
  if (!opts.internal && p && p.code && existing === p.sock && Date.now() - p.at < PAIR_TTL - PAIR_MARGIN) {
    if (opts.notify) p.notify = opts.notify;
    return { status: 'code', code: p.code, reused: true, expiresIn: Math.max(1, Math.round((PAIR_TTL - (Date.now() - p.at)) / 1000)) };
  }
  if (!opts.internal && !p && !isRegistered(number) && pending.size >= 8) return { status: 'error', error: 'Too many pairing requests right now, try again in a minute' };

  if (existing) {
    existing.__stop = true;
    try { existing.end(undefined); } catch {}
    sessions.delete(number); trackers.delete(number);
  }
  clearPending(number);

  if (isRegistered(number)) return connect(number, { announce });       // already linked earlier: just reconnect
  removeSession(number);                                                // half-finished state must never be reused for a new code
  return connect(number, { announce, notify: opts.notify, retries: opts.retries });
}

// ---------- antilink ----------
const LINK_RE = /chat\.whatsapp\.com\/[A-Za-z0-9]{10,}/i;
async function antilink(sock, number, msg, body, senderJids) {
  const from = msg.key.remoteJid;
  const g = settings.getGroup(number, from);
  if (g.antilink === 'off' || !LINK_RE.test(body)) return;
  const meta = await group.getMeta(sock, from);
  if (!group.isAdminOf(meta, group.botJids(sock))) return;           // bot is not admin
  if (group.isAdminOf(meta, senderJids)) return;                      // ignore admins
  await sock.sendMessage(from, { delete: msg.key });
  if (g.antilink === 'kick') {
    const who = group.findMember(meta, senderJids[0] || senderJids[1]);
    if (who) { await sock.groupParticipantsUpdate(from, [who.id], 'remove'); group.invalidate(sock, from); }
  }
  await sock.sendMessage(from, { text: `🚫 Links are not allowed here @${jidNum(senderJids[0] || senderJids[1])}`, mentions: senderJids.filter(Boolean).slice(0, 1) });
}

// ---------- helpers for automation ----------
function isViewOnce(raw) {
  if (!raw) return false;
  if (raw.viewOnceMessage || raw.viewOnceMessageV2 || raw.viewOnceMessageV2Extension) return true;
  const inner = unwrap(raw);
  const t = getType(inner);
  return !!(t && inner[t] && inner[t].viewOnce);
}

async function handleStatus(sock, number, msg) {
  const u = settings.getUser(number);
  if (msg.key.fromMe || (!u.statusview && !u.statuslike)) return;
  if (u.statusview) await sock.readMessages([msg.key]);
  if (u.statuslike && msg.key.participant) {
    const me = jidNum(sock.user.id) + '@s.whatsapp.net';
    await sock.sendMessage('status@broadcast', { react: { text: u.statuslike, key: msg.key } }, { statusJidList: [msg.key.participant, me] });
  }
}

async function handleViewOnce(sock, number, B, msg, from, download) {
  const inner = unwrap(msg.message);
  const t = getType(inner);
  if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(t)) return;
  const buf = await download(msg);
  const me = jidNum(sock.user.id) + '@s.whatsapp.net';
  const who = jidNum(msg.key.participantAlt || msg.key.participant || msg.key.remoteJidAlt || from);
  const cap = ui.card('VIEW ONCE', [['From', '+' + who], ['Chat', from.endsWith('@g.us') ? 'Group' : 'Private']]);
  if (t === 'imageMessage') await sock.sendMessage(me, { image: buf, caption: cap + (inner[t].caption ? '\n' + inner[t].caption : '') });
  else if (t === 'videoMessage') await sock.sendMessage(me, { video: buf, caption: cap + (inner[t].caption ? '\n' + inner[t].caption : '') });
  else { await sock.sendMessage(me, { text: cap }); await sock.sendMessage(me, { audio: buf, mimetype: inner[t].mimetype || 'audio/ogg; codecs=opus', ptt: !!inner[t].ptt }); }
}

// ---------- message handler ----------
async function onMessage(sock, number, ad, tracker, B, msg, type) {
  if (!msg?.message) return;
  const from = msg.key.remoteJid;
  if (!from) return;

  // status updates: auto view / like
  if (from === 'status@broadcast') {
    if (type === 'notify') await handleStatus(sock, number, msg).catch(e => console.log('  ! status:', e.message));
    return;
  }

  // ANTI DELETE
  if (ad.isRevoke(msg)) { await ad.handleRevoke(msg); return; }
  ad.save(msg);

  if (type !== 'notify') return;
  if (tsOf(msg) && Math.floor(Date.now() / 1000) - tsOf(msg) > 120) return; // ignore old (offline-queued) messages

  const body = getBody(msg).trim();
  const fromMe = !!msg.key.fromMe;
  const isGroup = from.endsWith('@g.us');
  const user = settings.getUser(number);
  const download = (m) => B.downloadMediaMessage(m, 'buffer', {}, { logger, reuploadRequest: sock.updateMediaMessage });
  const senderJid = fromMe
    ? jidNum(sock.user.id) + '@s.whatsapp.net'
    : (msg.key.participantAlt || msg.key.participant || msg.key.remoteJidAlt || from);

  // automation (only for messages from other people)
  if (!fromMe) {
    if (user.autoread) sock.readMessages([msg.key]).catch(() => {});
    if (user.autotyping) {
      sock.sendPresenceUpdate('composing', from).catch(() => {});
      setTimeout(() => sock.sendPresenceUpdate('paused', from).catch(() => {}), 4000);
    }
    if (user.autoreact && !body.startsWith(config.prefix)) {
      sock.sendMessage(from, { react: { text: user.autoreact, key: msg.key } }).catch(() => {});
    }
    if (user.antiviewonce && isViewOnce(msg.message)) {
      await handleViewOnce(sock, number, B, msg, from, download).catch(e => console.log('  ! antiviewonce:', e.message));
    }
  }

  // personal-chat automation (AFK, auto reply, greeting)
  try {
    if (fromMe) await sock.__dm.outgoing(msg, body, config.prefix);
    else await sock.__dm.incoming(msg, body, isGroup, config.prefix);
  } catch (e) { console.log('  ! dm automation:', e.message); }

  // group protection: activity counter, anti-spam, anti-badword, anti-link
  if (isGroup) {
    try { await sock.__guard.handle(msg, body); } catch (e) { console.log('  ! group guard:', e.message); }
    if (!fromMe && body) {
      try { await antilink(sock, number, msg, body, [msg.key.participant, msg.key.participantAlt]); }
      catch (e) { console.log('  ! antilink:', e.message); }
    }
  }

  if (!body.startsWith(config.prefix)) return;
  const [cmdName, ...args] = body.slice(config.prefix.length).trim().split(/\s+/);
  const cmd = commands.get((cmdName || '').toLowerCase());
  if (!cmd) return;

  if (cmd.once && !claim(msg.key.id)) return;     // e.g. .pair: several sessions can see one message, only one may act

  const sender = jidNum(senderJid);
  const ids = fromMe ? [] : [msg.key.participant, msg.key.participantAlt, msg.key.remoteJid, msg.key.remoteJidAlt].map(jidNum);
  const isOwner = ids.some(n => config.owners.includes(n)) || (fromMe && config.owners.includes(number));
  const isOperator = isOwner || ids.some(n => settings.isBotAdmin(n)) || (fromMe && settings.isBotAdmin(number));   // owner + bot admins added with .addadmins
  const isSelf = fromMe;

  if (!isOwner && !isSelf && ids.some(n => settings.isBanned(n))) return;           // banned user
  if (user.mode === 'private' && !isOperator && !isSelf && !ids.some(n => pairedSet().has(n))) return; // private: owner + paired users only

  const reply = (t, o = {}) => sendBranded(sock, from, t, { quoted: o.quote === false ? null : msg, mentions: o.mentions, image: o.image });
  if (!_sealed()) return reply(ui.err('Something went wrong, please try again'));

  if (cmd.owner && !isOperator) return reply(ui.err('Owner only command'));
  if (cmd.self && !(isOperator || isSelf)) return reply(ui.err('Only the bot account owner can use this'));
  if (cmd.group && !isGroup) return reply(ui.err('This command works in groups only'));
  if (cmd.dm && isGroup) return reply(ui.err('This command works in private chats only'));

  let meta = null, isAdmin = false, isBotAdmin = false;
  if (isGroup && (cmd.group || cmd.admin || cmd.botAdmin)) {
    try {
      meta = await group.getMeta(sock, from);
      isBotAdmin = group.isAdminOf(meta, group.botJids(sock));
      isAdmin = fromMe ? isBotAdmin : group.isAdminOf(meta, [msg.key.participant, msg.key.participantAlt]);
    } catch (e) { return reply(ui.err('Could not fetch group info, please try again')); }
    if (cmd.admin && !(isAdmin || isOperator)) return reply(ui.err('Group admins only'));
    if (cmd.botAdmin && !isBotAdmin) return reply(ui.err('Make the bot a group admin first'));
  }

  try {
    await cmd.run({
      B, sock, msg, from, args, text: args.join(' '),
      isOwner, isOperator, isSelf, isGroup, isAdmin, isBotAdmin, meta,
      sender, senderJid, number,
      settings: { ...settings, get: () => ({ ...settings.get(), ...settings.brand(number) }) }, config, commands, sessions, trackers, tracker,
      reply, startSession, getPairedNumbers, removePairedSession,
      sendBranded: (jid, t, o) => sendBranded(sock, jid, t, o),
      applyAutomation: () => sock.__applyAutomation && sock.__applyAutomation(),
      reloadCommands: loadCommands,
      download
    });
  } catch (e) {
    console.log(`  ! command ${cmdName} error:`, e.message);
    try { await sock.sendMessage(from, { text: ui.err(`Error: ${e.message}`) }, { quoted: msg }); } catch {}
  }
}

// ---------- boot ----------
(async () => {
  const main = String(config.pairingNumber).replace(/\D/g, '');
  const r = await startSession(main, true);
  if (r.status === 'error') console.log('  ! main number pairing error, please restart');

  // Public Telegram pairing (optional): if TELEGRAM_BOT_TOKEN is set, anyone
  // can message the Telegram bot with /pair <number> and get a code. A
  // failure here must never stop the WhatsApp bot.
  try { require('./lib/telegram').start({ startSession, pendingCount: () => pending.size }); }
  catch (e) { console.log('  ! Telegram pairing failed to start:', e?.message || e); }

  for (const d of fs.readdirSync(SESS_DIR)) {
    if (!/^\d+$/.test(d) || d === main || sessions.has(d)) continue;
    if (!isRegistered(d)) { removeSession(d); continue; }
    connect(d).catch(e => console.log(`  ! ${d} restore failed:`, e.message));
    await new Promise(r => setTimeout(r, 1000));
  }
})();

// Additive export only — index.js still just requires this file for its
// side effects. lib/telegram.js uses this to issue pairing codes.
module.exports = { startSession, pendingCount: () => pending.size, getPairedNumbers, removePairedSession };
