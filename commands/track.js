const { card, err, ok } = require('../lib/ui');
const { pickTargets, jidNum } = require('../lib/utils');

const OPTS = ['online', 'offline', 'typing', 'dp', 'about'];
const ago = (ts) => {
  if (!ts) return 'never';
  const s = Math.round((Date.now() - ts) / 1000);
  return s < 60 ? `${s}s ago` : s < 3600 ? `${Math.floor(s / 60)}m ago` : s < 86400 ? `${Math.floor(s / 3600)}h ago` : `${Math.floor(s / 86400)}d ago`;
};

// .track 92xxx        start tracking
// .track list         all tracked numbers (live status)
// .track info 92xxx   stats of one number
// .track stop 92xxx   (or: stop all)
// .track speed 10     check interval in seconds (8-300, default 15)
// .track typing on    toggle alerts: online | offline | typing | dp | about
// .track status       what the tracker can see right now (use this if alerts do not arrive)
// .track test         sends a test alert to your paired number
module.exports = {
  name: 'track', alias: ['tracker'], category: 'TOOLS', self: true,
  run: async ({ sock, msg, args, reply, tracker, config }) => {
    const p = config.prefix;
    const a = (args[0] || '').toLowerCase();

    if (a === 'test') {
      const ok2 = await tracker.testAlert();
      return reply(ok2 ? ok('Test alert sent to your paired number. Check your own chat ("You").') : err('Could not deliver the test alert. Check the console for details.'));
    }

    if (a === 'status') {
      const d = tracker.status();
      const last = d.lastPresence ? `${d.lastPresence.state} (+${d.lastPresence.num}, ${ago(d.lastPresence.at)})` : 'none yet';
      return reply(card('TRACK STATUS', [['Tracking', `${d.targets} number(s)`], ['Poller', d.polling ? '✅ running' : '❌ stopped'],
        ['Presence events', d.presenceEvents], ['Last presence', last], ['DP checks', `${d.dpChecks} (hidden: ${d.dpHidden}, errors: ${d.dpError})`],
        ['About checks', `${d.aboutChecks} (errors: ${d.aboutError})`], ['Alerts sent', d.alertsSent], ['Alerts failed', d.notifyFail + (d.notifyLastError ? ` (${d.notifyLastError})` : '')],
        ...(d.dpLastError ? [['Last DP error', d.dpLastError.slice(0, 80)]] : [])]));
    }

    if (a === 'list') {
      const l = tracker.list();
      return reply(card('TRACKING', [['Total', l.length], ['Speed', tracker.getOpts().speed + 's'],
        ...l.map(t => `${t.online ? '🟢' : '⚫'} +${t.num}`)]));
    }

    if (a === 'info') {
      const t = pickTargets(msg, args.slice(1));
      if (!t.length) return reply(err(`Use: ${p}track info 923xxxxxxxxx`));
      const i = tracker.info(jidNum(t[0]));
      if (!i) return reply(err('This number is not being tracked'));
      return reply(card('TRACK INFO', [['Number', '+' + i.num], ['Now', i.online ? '🟢 Online' : '⚫ Offline'],
        ['Times online', i.stats.online], ['Last online', ago(i.stats.lastOnline)], ['Last offline', ago(i.stats.lastOffline)],
        ['DP changes', i.stats.dp], ['Last DP change', ago(i.stats.lastDp)], ['About changes', i.stats.about], ['Tracking since', ago(i.since)]]));
    }

    if (a === 'stop' || a === 'off' || a === 'remove') {
      if ((args[1] || '').toLowerCase() === 'all') {
        const l = tracker.list(); l.forEach(t => tracker.remove(t.num));
        return reply(ok(`${l.length} trackings stopped`));
      }
      const t = pickTargets(msg, args.slice(1));
      if (!t.length) return reply(err(`Use: ${p}track stop 923xxxxxxxxx`));
      const n = jidNum(t[0]);
      return reply(tracker.remove(n) ? ok(`Stopped tracking +${n}`) : err('This number is not being tracked'));
    }

    if (a === 'speed') {
      const sec = Number(args[1]);
      if (!sec) return reply(card('TRACK SPEED', [['Now', tracker.getOpts().speed + 's'], ['Change', `${p}track speed 10`], ['Range', '8 - 300 seconds']]));
      const o = tracker.setOpt('speed', sec);
      return reply(ok(`Check interval set to ${o.speed}s`));
    }

    if (OPTS.includes(a)) {
      const v = (args[1] || '').toLowerCase();
      if (v !== 'on' && v !== 'off') return reply(err(`Use: ${p}track ${a} on | off`));
      tracker.setOpt(a, v === 'on');
      return reply(ok(`${a} alerts ${v === 'on' ? 'enabled' : 'disabled'}`));
    }

    if (a === 'settings' || a === 'alerts') {
      const o = tracker.getOpts();
      return reply(card('TRACK SETTINGS', [['Speed', o.speed + 's'], ...OPTS.map(k => [k, o[k] ? '✅ ON' : '❌ OFF'])]));
    }

    const t = pickTargets(msg, args);
    if (!t.length) return reply(card('TRACK', [['Start', `${p}track 923xxxxxxxxx`], ['List', `${p}track list`], ['Info', `${p}track info 923xx`],
      ['Stop', `${p}track stop 923xx`], ['Speed', `${p}track speed 10`], ['Alerts', `${p}track settings`], ['Diagnose', `${p}track status`]]));
    let jid = t[0], lidHint = null;
    const num = jidNum(jid);
    if (jid.endsWith('@s.whatsapp.net')) {
      const r = await sock.onWhatsApp(num).catch(() => null);
      const x = Array.isArray(r) ? r[0] : null;
      if (x && x.exists === false) return reply(err(`+${num} is not on WhatsApp`));
      if (x?.jid) jid = x.jid;
      if (x?.lid) lidHint = x.lid;
    } else if (jid.endsWith('@lid')) lidHint = jid;
    const base = await tracker.add(num, jid, lidHint);
    const o = tracker.getOpts();
    const pres = await tracker.probe(num, 7000);
    const picTxt = base.pic ? '✅ visible (saved)' : base.picState === 'hidden' ? '🔒 hidden by their privacy' : base.picState === 'none' ? 'No DP set' : '⚠️ could not check';
    const aboutTxt = base.aboutState === 'ok' ? (base.about ? '✅ readable (saved)' : 'Empty / hidden') : '⚠️ could not check';
    const presTxt = pres ? `✅ receiving (now: ${pres.state === 'unavailable' ? 'offline' : 'online'})` : '⏳ nothing yet (their privacy may hide online / last seen)';
    await reply(card('TRACKING ON', [['Number', '+' + num], ['DP', picTxt], ['About', aboutTxt], ['Online status', presTxt],
      ['Speed', o.speed + 's'], ['Alerts', ['online', 'offline', 'typing', 'dp', 'about'].filter(k => o[k]).join(' • ')], ['Sent to', 'Your paired number'],
      ['Check', `${p}track status  |  ${p}track test`]]));
  }
};
