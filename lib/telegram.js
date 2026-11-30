// Telegram pairing for SOURAJITVFX — public bot, anyone can /pair.
//
// No new dependencies: only Node's built-in global fetch (Node 20+).
// The bot token is read from the TELEGRAM_BOT_TOKEN environment variable
// ONLY. It is never stored in a file, never logged, never sent in a reply.
// If the variable is unset, this module is a no-op and WhatsApp pairing
// (console code + .pair) keeps working exactly as before.
//
// Wiring: main.js passes its own startSession in via start({ startSession }).
// This file never requires main.js (that would be a circular require).
// All Telegram failures are caught and logged in one short line — a
// Telegram outage must never crash the WhatsApp bot.

const { normalizePhone } = require('./utils');

const API_BASE = 'https://api.telegram.org/bot';
const LONG_POLL_TIMEOUT = 30; // seconds, Telegram getUpdates timeout
const MAX_PER_CHAT = 3; // /pair requests per Telegram chat
const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_PENDING = 8; // mirrors the WhatsApp pairing guard in main.js
const RETRY_BASE_MS = 5000;
const RETRY_MAX_MS = 30000;

const HELP =
  'SOURAJITVFX — pairing bot.\n\n' +
  'Send:\n/pair 88017XXXXXXXX\n\n' +
  'I will reply with a pairing code. Then on that WhatsApp number:\n' +
  '1. Open WhatsApp\n' +
  '2. Linked devices > Link a device\n' +
  '3. Choose "Link with phone number instead"\n' +
  '4. Enter the code\n\n' +
  'The code is valid for about 2.5 minutes. ' +
  'If you get a newer code, use the newest one only.';

const USAGE =
  'Send a WhatsApp number with country code, like:\n/pair 88017XXXXXXXX\n\n' +
  'Digits only (10-15 digits). A local number starting with 0 is also accepted.';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchJson(url, { timeoutMs = 40000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    const body = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, body };
  } finally {
    clearTimeout(t);
  }
}

function start({ startSession, pendingCount } = {}) {
  const token = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!token) {
    console.log('  - Telegram pairing disabled (set TELEGRAM_BOT_TOKEN to enable it)');
    return { enabled: false, stop: () => {} };
  }
  if (typeof startSession !== 'function') {
    console.log('  ! Telegram pairing disabled (no pairing entry point)');
    return { enabled: false, stop: () => {} };
  }

  const api = (method) => `${API_BASE}${token}/${method}`;
  let stopped = false;
  let offset = 0;
  let backoffMs = RETRY_BASE_MS;
  let authLogged = false;
  // chatId -> [timestamps of /pair attempts in the current window]
  const rate = new Map();

  const stop = () => { stopped = true; };

  async function send(chatId, text, { html = false } = {}) {
    try {
      const params = new URLSearchParams({
        chat_id: String(chatId),
        text,
        ...(html ? { parse_mode: 'HTML' } : {}),
      });
      const { ok, status, body } = await fetchJson(`${api('sendMessage')}?${params}`, { timeoutMs: 20000 });
      if (!ok) console.log(`  ! Telegram send failed (${status}): ${String(body?.description || 'unknown').slice(0, 80)}`);
    } catch (e) {
      console.log(`  ! Telegram send failed: ${String(e?.message || e).slice(0, 80)}`);
    }
  }

  function rateLimited(chatId) {
    const now = Date.now();
    const list = (rate.get(chatId) || []).filter((t) => now - t < RATE_WINDOW_MS);
    if (list.length >= MAX_PER_CHAT) {
      rate.set(chatId, list);
      return true;
    }
    list.push(now);
    rate.set(chatId, list);
    return false;
  }

  async function handlePair(chatId, rawArg) {
    // Mirror the WhatsApp .pair validation: strip non-digits, let
    // normalizePhone add the default country code for a leading 0.
    const number = normalizePhone(String(rawArg || ''));
    if (!number || !/^\d{10,15}$/.test(number)) {
      await send(chatId, USAGE);
      return;
    }
    if (rateLimited(chatId)) {
      await send(chatId, 'Too many pairing requests from this chat. Please wait a few minutes and try again.');
      return;
    }
    const pending = typeof pendingCount === 'function' ? pendingCount() : 0;
    if (pending >= MAX_PENDING) {
      await send(chatId, 'Too many pairing requests right now, please try again in a minute.');
      return;
    }

    let result;
    try {
      // Later events (code reset / expired / paired) are sent back to this chat.
      const notify = (text) => send(chatId, String(text || ''));
      result = await startSession(number, false, { notify });
    } catch (e) {
      console.log(`  ! Telegram pairing error: ${String(e?.message || e).slice(0, 80)}`);
      await send(chatId, 'Could not generate a code, please try again.');
      return;
    }

    if (!result || typeof result !== 'object') {
      await send(chatId, 'Could not generate a code, please try again.');
      return;
    }
    if (result.status === 'code') {
      const mins = Math.max(1, Math.round((result.expiresIn || 150) / 60));
      await send(chatId,
        `Pairing code for <b>+${esc(number)}</b>\n\n` +
        `Code: <code>${esc(result.code)}</code>\n` +
        `Valid for: ~${mins} minute${mins === 1 ? '' : 's'}\n\n` +
        `1. Open WhatsApp on +${esc(number)} (this exact number)\n` +
        `2. Linked devices &gt; Link a device\n` +
        `3. Choose "Link with phone number instead"\n` +
        `4. Enter the code above\n\n` +
        `If you get a newer code, use the newest one only.`,
        { html: true });
      return;
    }
    if (result.status === 'paired') {
      await send(chatId, `+${esc(number)} is already paired.`);
      return;
    }
    // Generic failure only — never leak internal errors.
    await send(chatId, 'Could not generate a code, please try again.');
  }

  async function handleUpdate(update) {
    const msg = update?.message;
    if (!msg || typeof msg.text !== 'string') return;
    const chatId = msg.chat?.id;
    if (!chatId) return;
    const text = msg.text.trim();
    if (!text) return;

    // Pairing codes must not be handed out in groups — ask for a private chat.
    if (msg.chat?.type && msg.chat.type !== 'private') {
      if (/^\/pair\b/.test(text)) await send(chatId, 'Please message me privately for a pairing code: /pair 88017XXXXXXXX');
      return;
    }

    if (!text.startsWith('/')) { await send(chatId, HELP); return; }

    const [cmdRaw, ...rest] = text.split(/\s+/);
    const cmd = cmdRaw.split('@')[0].toLowerCase();
    if (cmd === '/start' || cmd === '/help') {
      await send(chatId, HELP);
      return;
    }
    if (cmd === '/pair') {
      await handlePair(chatId, rest.join(''));
      return;
    }
    await send(chatId, HELP);
  }

  async function poll() {
    while (!stopped) {
      try {
        const params = new URLSearchParams({
          offset: String(offset),
          timeout: String(LONG_POLL_TIMEOUT),
          allowed_updates: JSON.stringify(['message']),
        });
        const { ok, status, body } = await fetchJson(`${api('getUpdates')}?${params}`, {
          timeoutMs: (LONG_POLL_TIMEOUT + 15) * 1000,
        });
        if (!ok) {
          if (status === 401) {
            if (!authLogged) { console.log('  ! Telegram pairing disabled: token was rejected (check TELEGRAM_BOT_TOKEN)'); authLogged = true; }
            return; // do not hammer Telegram with a bad token
          }
          if (status === 409) console.log('  ! Telegram pairing conflict: another instance is polling (only one host may poll)');
          else console.log(`  ! Telegram getUpdates failed (${status}), retrying`);
          await sleep(backoffMs);
          backoffMs = Math.min(backoffMs * 2, RETRY_MAX_MS);
          continue;
        }
        backoffMs = RETRY_BASE_MS;
        const updates = Array.isArray(body?.result) ? body.result : [];
        for (const u of updates) {
          offset = Math.max(offset, (u.update_id ?? 0) + 1);
          try { await handleUpdate(u); } catch (e) { console.log(`  ! Telegram update error: ${String(e?.message || e).slice(0, 80)}`); }
        }
        // Nothing new: pause briefly instead of hammering getUpdates.
        if (!updates.length) await sleep(1000);
      } catch (e) {
        if (stopped) return;
        console.log(`  ! Telegram polling error: ${String(e?.message || e).slice(0, 80)}`);
        await sleep(backoffMs);
        backoffMs = Math.min(backoffMs * 2, RETRY_MAX_MS);
      }
    }
  }

  // Fire-and-forget: a Telegram failure must never block WhatsApp startup.
  poll().catch((e) => console.log(`  ! Telegram pairing stopped: ${String(e?.message || e).slice(0, 80)}`));
  console.log('  ✔ Telegram pairing enabled (/pair)');
  return { enabled: true, stop };
}

module.exports = { start };
