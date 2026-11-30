const config = require('../config');
const http = require('./http');
const media = require('./media');

const apiBase = () => process.env.MULTIDOWN_API || config.downloaderApi || 'https://multidown.vercel.app/';

// ------------------------------------------------------------------ JSON analysis
const isUrl = (s) => typeof s === 'string' && /^https?:\/\//i.test(s) && s.length < 4000;
const extOf = (u) => { try { return new URL(u).pathname.split('.').pop().toLowerCase(); } catch { return ''; } };
const VIDEO_EXT = new Set(['mp4', 'webm', 'mov', 'mkv', 'm4v', '3gp']);
const AUDIO_EXT = new Set(['mp3', 'm4a', 'aac', 'ogg', 'opus', 'wav', 'weba', 'flac']);
const IMAGE_EXT = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic']);
const THUMB_KEY = /thumb|cover|poster|preview|avatar|icon|profile|banner|logo|background/i;
const PAGE_KEY = /(webpage|uploader|channel|profile|author|page|share|original|canonical|embed|referer|source_url|website|homepage|permalink)/i;
const MEDIA_KEY = /(url|link|download|dl|src|href|file|video|audio|image|photo|media|hd|sd|mp4|mp3|nowm|wm|play|stream|music|sound)/i;

function collect(root) {
  const found = [], seen = new Set();
  // grp = { arr, item } when the node sits inside an array element (carousel / list of formats)
  (function walk(node, key, parent, grp, depth) {
    if (node == null || depth > 9) return;
    if (typeof node === 'string') {
      if (isUrl(node) && !seen.has(node)) { seen.add(node); found.push({ url: node, key: key || '', parent: parent || {}, group: grp, order: found.length }); }
      return;
    }
    if (Array.isArray(node)) { node.forEach(v => walk(v, key, parent, { arr: node, item: v }, depth + 1)); return; }
    if (typeof node === 'object') for (const [k, v] of Object.entries(node)) walk(v, k, node, grp, depth + 1);
  })(root, '', null, null, 0);
  return found;
}

const str = (x) => (typeof x === 'string' || typeof x === 'number' ? String(x).toLowerCase() : '');

function classify(c) {
  const key = c.key || '';
  const ext = extOf(c.url);
  const p = c.parent || {};
  if (THUMB_KEY.test(key)) return 'thumb';
  if (VIDEO_EXT.has(ext)) return 'video';
  if (AUDIO_EXT.has(ext)) return 'audio';
  if (IMAGE_EXT.has(ext)) return 'image';
  if (ext === 'm3u8') return 'hls';
  const hints = [key, p.type, p.mime, p.mimeType, p.mime_type, p.format, p.ext, p.extension, p.kind, p.media_type, p.mediaType].map(str).join(' ');
  if (/audio|mp3|m4a|music|sound/.test(hints)) return 'audio';
  if (/video|mp4|webm|nowm|watermark|hd|sd/.test(hints)) return 'video';
  if (/image|photo|picture|jpg|jpeg|png/.test(hints)) return 'image';
  if (PAGE_KEY.test(key) || !MEDIA_KEY.test(key)) return 'ignore';
  return 'unknown';
}

function qualityOf(c) {
  const p = c.parent || {};
  const hay = [p.quality, p.resolution, p.label, p.format_note, p.qualityLabel, p.height, p.format, c.key].map(str).join(' ');
  let m = hay.match(/(?<!\d)(\d{3,4})\s*p\b/);
  if (m) return Number(m[1]);
  m = hay.match(/(\d{3,4})\s*x\s*(\d{3,4})/);
  if (m) return Math.min(Number(m[1]), Number(m[2]));
  if (typeof p.height === 'number' && p.height > 100) return p.height;
  if (/\bhd\b|hdplay|high/.test(hay)) return 720;
  if (/medium|\bmid\b/.test(hay)) return 480;
  if (/\bsd\b|low/.test(hay)) return 360;
  return 0;
}

function rankOf(c, type) {
  const p = c.parent || {};
  const hay = [c.key, p.type, p.label, p.quality, p.format_note, p.format].map(str).join(' ');
  let q = qualityOf(c);
  let r = type === 'video' || type === 'audio' || type === 'image' ? 100000 : 0;
  r += q <= 720 ? q : 700 - (q - 720) / 100;                          // prefer <= 720p (WhatsApp friendly)
  if (/no[_ -]?watermark|nowm|no_wm|without/.test(hay)) r += 5000;
  else if (/watermark|(^|[_ -])wm([_ -]|$)|wmplay/.test(hay)) r -= 5000;
  if (p.hasAudio === false || p.has_audio === false || p.audio === false || /video[ _-]?only|no[ _-]?audio|mute/.test(hay)) r -= 50000;
  if (type === 'audio') r += Number(String(p.bitrate || p.abr || 0).replace(/\D/g, '')) / 1000 || 0;
  return r;
}

function findText(root, keys) {
  const queue = [root];
  for (let i = 0; i < queue.length && i < 400; i++) {
    const n = queue[i];
    if (n && typeof n === 'object') {
      for (const k of keys) {
        const v = n[k];
        if (typeof v === 'string' && v.trim() && !isUrl(v) && v.length < 600) return v.trim();
        if (v && typeof v === 'object' && !Array.isArray(v)) {
          for (const kk of ['nickname', 'name', 'username', 'unique_id', 'title']) if (typeof v[kk] === 'string' && v[kk].trim()) return v[kk].trim();
        }
      }
      queue.push(...(Array.isArray(n) ? n : Object.values(n)));
    }
  }
  return '';
}

function apiError(root) {
  if (!root || typeof root !== 'object' || Array.isArray(root)) return '';
  const flagged = root.success === false || root.ok === false || root.status === false || /^(error|fail|failed)$/i.test(String(root.status || ''));
  const msg = [root.error, root.message, root.msg, root.detail, root.reason].find(x => typeof x === 'string' && x.trim())
    || (root.error && typeof root.error === 'object' && root.error.message);
  if (flagged || (typeof root.error === 'string' && root.error)) return String(msg || 'The service could not process this link');
  return '';
}

// Turn any JSON into { title, author, thumbnail, videos[], audios[], images[], hls[] } (sorted best first)
function analyze(json) {
  const cands = collect(json).map(c => ({ ...c, type: classify(c) })).filter(c => c.type !== 'ignore');
  const by = (t) => cands.filter(c => c.type === t).map(c => ({ ...c, rank: rankOf(c, t) })).sort((a, b) => b.rank - a.rank);
  const unknown = by('unknown');
  return {
    title: findText(json, ['title', 'caption', 'description', 'desc', 'text', 'name']),
    author: findText(json, ['author', 'uploader', 'username', 'nickname', 'channel', 'owner', 'user']),
    thumbnail: (cands.find(c => c.type === 'thumb') || {}).url || '',
    media: cands.filter(c => c.type === 'video' || c.type === 'image' || c.type === 'unknown'),
    videos: [...by('video'), ...unknown],
    audios: by('audio'),
    images: by('image'),
    hls: by('hls'),
    error: apiError(json)
  };
}

// Carousel / slideshow: an array with 2+ items (no quality labels) = several separate files
function carousel(media) {
  const groups = new Map();
  for (const c of media) {
    if (!c.group) continue;
    if (!groups.has(c.group.arr)) groups.set(c.group.arr, new Map());
    const items = groups.get(c.group.arr);
    if (!items.has(c.group.item)) items.set(c.group.item, []);
    items.get(c.group.item).push(c);
  }
  let best = null;
  for (const items of groups.values()) {
    if (items.size < 2) continue;
    const all = [...items.values()].flat();
    if (all.some(c => qualityOf(c) > 0)) continue;                 // quality variants of one video, not a carousel
    if (!best || items.size > best.size) best = items;
  }
  if (!best) return null;
  return [...best.values()]
    .map(list => list.map(c => ({ ...c, rank: rankOf(c, c.type) })).sort((a, b) => b.rank - a.rank)[0])
    .sort((a, b) => a.order - b.order);
}

// ------------------------------------------------------------------ API call
async function callApi(link) {
  const u = new URL(apiBase());
  u.searchParams.set('url', link);
  const res = await http.request(u.toString(), { timeout: 90000, headers: { accept: 'application/json,*/*' } });
  const ct = res.headers.get('content-type') || '';
  if (/^(video|audio|image)\//i.test(ct)) {                      // API streams the file itself
    try { await res.body.cancel(); } catch {}
    const kind = ct.startsWith('audio') ? 'audio' : ct.startsWith('image') ? 'image' : 'video';
    return { direct: { url: u.toString(), type: kind } };
  }
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  if (!json) {
    const urls = [...new Set(text.match(/https?:\/\/[^\s"'<>\\)]+/g) || [])];
    if (!urls.length) throw new Error(res.ok ? 'The download service returned nothing usable' : `The download service is unavailable (HTTP ${res.status})`);
    json = { urls };
  } else if (!res.ok && !apiError(json)) {
    throw new Error(`The download service is unavailable (HTTP ${res.status})`);
  }
  return { json };
}

async function fetchFile(url, wantAudio) {
  if (extOf(url) === 'm3u8') return { kind: 'video', buffer: await media.hlsToMp4(url), mime: 'video/mp4' };
  const { buffer } = await http.getBuffer(url, { max: 90 * 1024 * 1024 });
  const sn = media.sniff(buffer);
  if (sn.kind === 'text') throw new Error('Link returned a web page instead of a file');
  if (sn.kind === 'hls') return { kind: 'video', buffer: await media.hlsToMp4(url), mime: 'video/mp4' };
  if (sn.kind === 'unknown') throw new Error('Unknown file type');
  return media.normalise(buffer, wantAudio ? 'audio' : undefined);
}

// want: 'auto' | 'video' | 'audio'
async function getMedia(link, { want = 'auto' } = {}) {
  const api = await callApi(link);
  let info;
  if (api.direct) info = { title: '', author: '', thumbnail: '', videos: [], audios: [], images: [], hls: [], error: '', [api.direct.type + 's']: [{ url: api.direct.url, group: null, parent: {}, key: 'url', type: api.direct.type }], media: [] };
  else info = analyze(api.json);
  if (info.error && !info.videos.length && !info.audios.length && !info.images.length) throw new Error(info.error);

  let plan = [];   // ordered list of groups: each group = candidates to try for ONE output file
  if (want === 'audio') {
    if (info.audios.length) plan.push(info.audios.slice(0, 3));
    else if (info.videos.length) plan.push([...info.videos].reverse().slice(0, 2));     // smallest video -> mp3
    else if (info.hls.length) plan.push(info.hls.slice(0, 1));
  } else {
    const car = carousel(info.media);
    if (car) car.slice(0, 10).forEach(c => plan.push([c]));
    else if (info.videos.length) {
      const vids = info.videos.filter(c => c.type === 'video');
      plan.push((vids.length ? vids : info.videos).slice(0, 4));
    } else if (info.hls.length) plan.push(info.hls.slice(0, 1));
    else if (info.images.length) plan.push(info.images.slice(0, 3));
    else if (info.audios.length) plan.push(info.audios.slice(0, 3));
  }
  if (!plan.length) throw new Error(info.error || 'No downloadable media found for this link');

  const files = [], links = [];
  for (const group of plan) {
    let done = false, lastErr = null;
    for (const c of group) {
      try {
        const f = await fetchFile(c.url, want === 'audio');
        files.push({ ...f, url: c.url });
        done = true; break;
      } catch (e) {
        lastErr = e;
        if (e.code === 'TOO_LARGE') { links.push(c.url); done = true; break; }   // too big for WhatsApp: give the link
      }
    }
    if (!done && lastErr && !files.length && plan.length === 1) throw new Error(lastErr.message);
  }
  if (!files.length && !links.length) throw new Error('Could not download the media (the link may have expired). Try again.');
  return { title: info.title, author: info.author, thumbnail: info.thumbnail, files, links };
}

module.exports = { getMedia, analyze, callApi, apiBase };
