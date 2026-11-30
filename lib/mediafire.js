const http = require('./http');
const { callApi, analyze } = require('./multidown');

const MIME = { zip: 'application/zip', rar: 'application/vnd.rar', '7z': 'application/x-7z-compressed', apk: 'application/vnd.android.package-archive', pdf: 'application/pdf', mp4: 'video/mp4', mp3: 'audio/mpeg', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', txt: 'text/plain', json: 'application/json',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', exe: 'application/vnd.microsoft.portable-executable', iso: 'application/x-iso9660-image' };
const mimeOf = (name) => MIME[String(name).split('.').pop().toLowerCase()] || 'application/octet-stream';
const decode = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&#x2F;/g, '/').replace(/&quot;/g, '"').trim();

// Read the MediaFire page and find the real download link
async function fromPage(link) {
  const html = await http.getText(link, { timeout: 30000, headers: { accept: 'text/html,*/*' } });
  const btn = (html.match(/<a[^>]*id=["']downloadButton["'][^>]*>/i) || [])[0] || '';
  let direct = '';
  const scrambled = (btn.match(/data-scrambled-url=["']([^"']+)["']/i) || html.match(/data-scrambled-url=["']([^"']+)["']/i) || [])[1];
  if (scrambled) { try { direct = Buffer.from(scrambled, 'base64').toString('utf8'); } catch {} }
  if (!/^https?:\/\//.test(direct)) direct = decode((btn.match(/href=["']([^"']+)["']/i) || [])[1]);
  if (!/^https?:\/\//.test(direct)) direct = decode((html.match(/href=["'](https?:\/\/download[0-9]*\.mediafire\.com[^"']+)["']/i) || [])[1]);
  if (!/^https?:\/\//.test(direct)) throw new Error('Download button not found on the page');
  let name = decode((html.match(/<div class=["']filename["'][^>]*>([^<]+)</i) || html.match(/class=["']dl-btn-label["'][^>]*title=["']([^"']+)["']/i) || [])[1]);
  if (!name) { try { name = decodeURIComponent(new URL(direct).pathname.split('/').pop()); } catch {} }
  const size = decode((html.match(/File size:\s*<span>([^<]+)<\/span>/i) || html.match(/Download\s*\(([^)]+)\)/i) || [])[1]);
  return { direct, name: name || 'mediafire_file', size };
}

// Fallback: ask the multidown API
async function fromApi(link) {
  const api = await callApi(link);
  if (api.direct) return { direct: api.direct.url, name: 'mediafire_file', size: '' };
  const info = analyze(api.json);
  const c = [...info.videos, ...info.audios, ...info.images][0];
  if (!c) throw new Error(info.error || 'The download service found no file');
  let name = ''; try { name = decodeURIComponent(new URL(c.url).pathname.split('/').pop()); } catch {}
  return { direct: c.url, name: info.title || name || 'mediafire_file', size: '' };
}

async function resolve(link) {
  try { return await fromPage(link); }
  catch (e1) {
    try { return await fromApi(link); }
    catch (e2) { throw new Error(`Could not get the MediaFire link (${e1.message}; ${e2.message})`); }
  }
}

module.exports = { resolve, mimeOf };
