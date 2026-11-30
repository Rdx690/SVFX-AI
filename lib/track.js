const fs = require('fs');
const path = require('path');
const config = require('../config');
const { jidNum } = require('./utils');

const DEFAULT_OPTS = { speed: 15, online: true, offline: true, typing: false, dp: true, about: true };
const withTimeout = (p, ms = 12000) => Promise.race([Promise.resolve(p), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// Advanced tracker: instant presence alerts + fast DP / about change detection.
// Handles both phone-number JIDs and the newer @lid JIDs. Alerts go to the paired number.
module.exports = function createTracker({ sock, number, dir, notify }) {
  const file = path.join(dir, 'track.json');
  const load = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } };

  // state = { opts, targets }  (old flat format is migrated automatically)
  function read() {
    let s = load()[number] || {};
    if (!s.targets) {
      const targets = {};
      for (const [k, v] of Object.entries(s)) if (v && v.jid) targets[k] = v;
      s = { opts: {}, targets };
    }
    s.opts = { ...DEFAULT_OPTS, ...(s.opts || {}) };
    return s;
  }
  function write(s) { const all = load(); all[number] = s; fs.writeFileSync(file, JSON.stringify(all, null, 2)); }

  const online = new Map();      // num -> { since }
  const lastTyping = new Map();
  const lastSub = new Map();
  const misses = new Map();
  const waiters = new Map();     // num -> [resolve] (used by probe)
  let timer = null, keepTimer = null, polling = false, tick = 0;

  // diagnostics shown by ".track status"
  const diag = { presenceEvents: 0, lastPresence: null, dpChecks: 0, dpHidden: 0, dpError: 0, dpLastError: '', aboutChecks: 0, aboutError: 0,
    alertsSent: 0, notifyFail: 0, notifyLastError: '' };

  const picKey = (u) => (u ? String(u).split('?')[0] : null);
  const tz = () => config.timezone || 'Asia/Dhaka';
  const fmt = (d) => new Date(d).toLocaleString('en-GB', { timeZone: tz(), hour12: true });
  const dur = (ms) => { const s = Math.round(ms / 1000); return s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m` : s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`; };
  const head = (icon, title, num, rows = []) =>
    `${icon} *${title}*\n━━━━━━━━━━━━━━\n◈ *Number* › +${num}\n` + rows.map(([k, v]) => `◈ *${k}* › ${v}`).join('\n') + `${rows.length ? '\n' : ''}◈ *Time* › ${fmt(Date.now())}`;

  async function send(payload) {
    try { await notify(payload); diag.alertsSent++; return true; }
    catch (e) { diag.notifyFail++; diag.notifyLastError = e.message; console.log('  ! track alert could not be delivered:', e.message); return false; }
  }

  // ---------- LID <-> phone number mapping (newer Baileys / WhatsApp) ----------
  async function lidOf(jid) {
    try {
      const m = sock.signalRepository?.lidMapping;
      if (!m?.getLIDForPN) return null;
      return (await withTimeout(m.getLIDForPN(jid), 4000)) || null;
    } catch { return null; }
  }
  async function pnOf(lid) {
    try {
      const m = sock.signalRepository?.lidMapping;
      if (!m?.getPNForLID) return null;
      return (await withTimeout(m.getPNForLID(lid), 4000)) || null;
    } catch { return null; }
  }
  // find which tracked number an incoming id belongs to
  async function resolveTarget(s, ids) {
    for (const id of ids.filter(Boolean)) {
      const n = jidNum(id);
      if (s.targets[n]) return n;
      const byLid = Object.entries(s.targets).find(([, t]) => t.lid && jidNum(t.lid) === n);
      if (byLid) return byLid[0];
      if (String(id).endsWith('@lid')) {
        const pn = await pnOf(id);
        if (pn && s.targets[jidNum(pn)]) {
          const num = jidNum(pn);
          s.targets[num].lid = id; write(s);
          return num;
        }
      }
    }
    return null;
  }

  // ---------- WhatsApp lookups (never hang, never throw) ----------
  async function getPic(t) {
    diag.dpChecks++;
    for (const jid of [t.jid, t.lid].filter(Boolean)) {
      try { return { url: await withTimeout(sock.profilePictureUrl(jid, 'image')), state: 'ok' }; }
      catch (e) {
        const m = String(e?.message || e);
        if (/item-not-found|404/.test(m)) return { url: null, state: 'none' };
        if (/not-authorized|401|403|forbidden/.test(m)) { diag.dpHidden++; return { url: null, state: 'hidden' }; }
        diag.dpLastError = m; diag.dpError++;
      }
    }
    return { url: null, state: 'error' };
  }
  async function getAbout(t) {
    diag.aboutChecks++;
    for (const jid of [t.jid, t.lid].filter(Boolean)) {
      try {
        const r = await withTimeout(sock.fetchStatus(jid));
        const st = Array.isArray(r) ? r[0]?.status : r?.status;
        const text = typeof st === 'string' ? st : st?.status;
        const setAt = typeof st === 'object' && st?.setAt ? String(st.setAt) : null;
        if (typeof text === 'string') return { text, setAt, state: 'ok' };
      } catch (e) { diag.aboutError++; }
    }
    return { text: undefined, setAt: null, state: 'error' };
  }
  async function subscribe(num, t, force) {
    if (!force && Date.now() - (lastSub.get(num) || 0) < 40000) return;
    lastSub.set(num, Date.now());
    for (const jid of [t.jid, t.lid].filter(Boolean)) { try { await withTimeout(sock.presenceSubscribe(jid), 8000); } catch {} }
  }

  // ---------- public API ----------
  async function add(num, jid, lidHint) {
    const s = read();
    const t = { jid, lid: lidHint || null, pic: null, about: null, aboutAt: null, since: Date.now(),
      stats: { online: 0, dp: 0, about: 0, lastOnline: null, lastOffline: null, lastDp: null, lastAbout: null } };
    if (!t.lid) t.lid = await lidOf(jid);
    const pic = await getPic(t);
    const about = await getAbout(t);
    t.pic = picKey(pic.url);
    t.about = about.text ?? null;
    t.aboutAt = about.setAt;
    s.targets[num] = t;
    write(s);
    online.delete(num);
    await subscribe(num, t, true);
    ensureTimer(); keepOnline();
    return { pic: pic.url, picState: pic.state, about: about.text, aboutState: about.state, lid: t.lid };
  }
  function remove(num) {
    const s = read();
    if (!s.targets[num]) return false;
    delete s.targets[num]; write(s);
    online.delete(num); misses.delete(num); lastSub.delete(num);
    if (!Object.keys(s.targets).length) stop();
    return true;
  }
  const list = () => Object.entries(read().targets).map(([num, v]) => ({ num, ...v, online: online.has(num) }));
  const info = (num) => { const t = read().targets[num]; return t ? { num, ...t, online: online.has(num), onlineSince: online.get(num)?.since || null } : null; };
  const getOpts = () => read().opts;
  function setOpt(key, value) {
    const s = read();
    if (key === 'speed') value = Math.max(8, Math.min(300, Number(value) || DEFAULT_OPTS.speed));
    s.opts[key] = value; write(s);
    if (key === 'speed') { if (timer) clearInterval(timer); timer = null; ensureTimer(); }
    return s.opts;
  }
  const status = () => ({ ...diag, targets: Object.keys(read().targets).length, polling: !!timer });

  // wait for the first presence update of a number (used right after .track <number>)
  function probe(num, ms = 8000) {
    return new Promise((resolve) => {
      const arr = waiters.get(num) || [];
      const done = (v) => resolve(v);
      arr.push(done); waiters.set(num, arr);
      setTimeout(() => { const a = (waiters.get(num) || []).filter(f => f !== done); waiters.set(num, a); resolve(null); }, ms);
    });
  }
  const testAlert = () => send({ text: `✅ *TRACK TEST*\n━━━━━━━━━━━━━━\nIf you can read this, tracking alerts can reach you.\n◈ *Time* › ${fmt(Date.now())}` });

  // ---------- instant presence alerts ----------
  sock.ev.on('presence.update', async ({ id, presences }) => {
    try {
      const s = read();
      if (!Object.keys(s.targets).length) return;
      for (const [pj, p] of Object.entries(presences || {})) {
        const n = await resolveTarget(s, [pj, id]);
        const st = p?.lastKnownPresence;
        if (n) {
          diag.presenceEvents++; diag.lastPresence = { num: n, state: st, at: Date.now() };
          (waiters.get(n) || []).forEach(f => f({ state: st, at: Date.now() })); waiters.delete(n);
        }
        if (!n) continue;
        const t = s.targets[n];
        const isOn = st === 'available' || st === 'composing' || st === 'recording';

        if (isOn && !online.has(n)) {
          online.set(n, { since: Date.now() });
          t.stats.online = (t.stats.online || 0) + 1; t.stats.lastOnline = Date.now(); write(s);
          if (s.opts.online) await send({ text: head('🟢', 'ONLINE ALERT', n, [['Status', st === 'available' ? 'Online' : st === 'composing' ? 'Online (typing)' : 'Online (recording)'], ['Times seen online', t.stats.online]]) });
        }
        if ((st === 'composing' || st === 'recording') && s.opts.typing && Date.now() - (lastTyping.get(n) || 0) > 45000) {
          lastTyping.set(n, Date.now());
          await send({ text: head(st === 'composing' ? '⌨️' : '🎙️', st === 'composing' ? 'TYPING ALERT' : 'RECORDING ALERT', n) });
        }
        if (st === 'unavailable' && online.has(n)) {
          const since = online.get(n).since;
          online.delete(n);
          t.stats.lastOffline = Date.now(); write(s);
          if (s.opts.offline) {
            const rows = [['Was online for', dur(Date.now() - since)]];
            if (p.lastSeen) rows.push(['Last seen', fmt(Number(p.lastSeen) * 1000)]);
            await send({ text: head('⚫', 'OFFLINE ALERT', n, rows) });
          }
        }
      }
    } catch (e) { console.log('  ! track presence handler:', e.message); }
  });

  // WhatsApp pushes a DP change notification for contacts -> instant check
  sock.ev.on('contacts.update', async (updates) => {
    try {
      const s = read();
      for (const u of updates || []) {
        if (!u.imgUrl) continue;
        const n = await resolveTarget(s, [u.id, u.lid, u.phoneNumber]);
        if (n) checkTarget(n, false).catch(() => {});
      }
    } catch {}
  });

  // ---------- change detection ----------
  async function checkTarget(num, withAbout) {
    const s = read();
    const t = s.targets[num];
    if (!t) return;
    let dirty = false;

    if (s.opts.dp) {
      const pic = await getPic(t);
      if (pic.state !== 'error') {
        const k = picKey(pic.url);
        if (k !== t.pic) {
          if (k === null) {
            const c = (misses.get(num) || 0) + 1; misses.set(num, c);
            if (c >= 2) {
              t.pic = null; t.stats.dp++; t.stats.lastDp = Date.now(); misses.delete(num); dirty = true;
              await send({ text: head('🖼️', 'DP REMOVED', num, [['Total DP changes', t.stats.dp]]) });
            }
          } else {
            misses.delete(num);
            const had = !!t.pic;
            t.pic = k; t.stats.dp++; t.stats.lastDp = Date.now(); dirty = true;
            await send({ text: head('🖼️', had ? 'DP CHANGED' : 'DP ADDED', num, [['Total DP changes', t.stats.dp]]), image: pic.url });
          }
        } else misses.delete(num);
      }
    }

    if (withAbout && s.opts.about) {
      const a = await getAbout(t);
      if (a.state === 'ok') {
        if (t.about === null || t.about === undefined) { t.about = a.text; t.aboutAt = a.setAt; dirty = true; }
        else if (a.text !== t.about) {
          const old = t.about;
          t.about = a.text; t.aboutAt = a.setAt; t.stats.about++; t.stats.lastAbout = Date.now(); dirty = true;
          await send({ text: head('📝', old ? 'ABOUT CHANGED' : 'ABOUT SET', num, [['Old', old || '(empty)'], ['New', a.text || '(empty)']]) });
        } else if (a.setAt && t.aboutAt && a.setAt !== t.aboutAt) {
          t.aboutAt = a.setAt; t.stats.about++; t.stats.lastAbout = Date.now(); dirty = true;
          await send({ text: head('📝', 'ABOUT UPDATED', num, [['Text', a.text || '(empty)'], ['Note', 'Same text was set again']]) });
        } else if (a.setAt && !t.aboutAt) { t.aboutAt = a.setAt; dirty = true; }
      }
    }
    if (dirty) { const fresh = read(); if (fresh.targets[num]) { fresh.targets[num] = t; write(fresh); } }
  }

  async function pollOnce() {
    if (polling) return;
    polling = true;
    tick++;
    try {
      const s = read();
      for (const [num, t] of Object.entries(s.targets)) {
        await subscribe(num, t);
        await checkTarget(num, tick % 3 === 0);
        await sleep(800);
      }
    } finally { polling = false; }
  }

  function ensureTimer() {
    if (timer || !Object.keys(read().targets).length) return;
    timer = setInterval(() => pollOnce().catch(() => {}), read().opts.speed * 1000);
  }
  // WhatsApp only pushes presence while our own account is "available"
  function keepOnline() {
    if (keepTimer || !Object.keys(read().targets).length) return;
    const go = () => sock.sendPresenceUpdate('available').catch(() => {});
    go();
    keepTimer = setInterval(go, 120000);
  }
  async function start() {
    const s = read();
    for (const [num, t] of Object.entries(s.targets)) {
      if (!t.lid) { t.lid = await lidOf(t.jid); if (t.lid) { s.targets[num] = t; write(s); } }
      await subscribe(num, t, true);
    }
    ensureTimer(); keepOnline();
  }
  function stop() {
    if (timer) clearInterval(timer); timer = null;
    if (keepTimer) clearInterval(keepTimer); keepTimer = null;
  }

  return { add, remove, list, info, getOpts, setOpt, status, probe, testAlert, start, stop, pollOnce, checkTarget };
};
