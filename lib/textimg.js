const pf = require('./pixelfont');

function glyphSvg(text, { dot = 10, color = '#ffffff', gap = 2 } = {}) {
  const r = pf.render(text, 1);
  const w = r.w * (dot + gap) - gap, h = r.h * (dot + gap) - gap;
  let rects = '';
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (r.grid[y][x]) rects += `<rect x="${x * (dot + gap)}" y="${y * (dot + gap)}" width="${dot}" height="${dot}" rx="${Math.round(dot * 0.2)}"/>`;
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><g fill="${color}">${rects}</g></svg>`, w, h };
}

// text -> a standalone transparent PNG (sized to the text, dot-matrix style)
async function textToPng(text, opts = {}) {
  const sharp = require('sharp');
  const { svg, w, h } = glyphSvg(text, opts);
  return { buffer: await sharp(Buffer.from(svg)).png().toBuffer(), w, h };
}

// composite text onto an existing image (bottom-right by default), with a translucent backing strip for legibility
async function watermark(imageBuf, text, { position = 'bottom-right', opacity = 0.75, color = '#ffffff' } = {}) {
  const sharp = require('sharp');
  const base = sharp(imageBuf).rotate();
  const meta = await base.metadata();
  const W = meta.width || 512, H = meta.height || 512;
  const dot = Math.max(2, Math.round(W / 110));
  const { svg, w, h } = glyphSvg(text, { dot, color, gap: Math.max(1, Math.round(dot * 0.2)) });
  const pad = dot * 2;
  const stripSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w + pad * 2}" height="${h + pad * 2}">` +
    `<rect width="100%" height="100%" rx="${dot}" fill="black" fill-opacity="${opacity}"/></svg>`;
  const strip = await sharp(Buffer.from(stripSvg)).png().toBuffer();
  const mark = await sharp(Buffer.from(svg)).png().toBuffer();

  const tw = w + pad * 2, th = h + pad * 2, margin = Math.round(W * 0.03);
  const pos = {
    'bottom-right': { left: Math.max(0, W - tw - margin), top: Math.max(0, H - th - margin) },
    'bottom-left': { left: margin, top: Math.max(0, H - th - margin) },
    'top-right': { left: Math.max(0, W - tw - margin), top: margin },
    'top-left': { left: margin, top: margin },
    'center': { left: Math.max(0, Math.round((W - tw) / 2)), top: Math.max(0, Math.round((H - th) / 2)) }
  }[position] || { left: Math.max(0, W - tw - margin), top: Math.max(0, H - th - margin) };

  return base.composite([
    { input: strip, left: pos.left, top: pos.top },
    { input: mark, left: pos.left + pad, top: pos.top + pad }
  ]).jpeg({ quality: 92 }).toBuffer();
}

module.exports = { glyphSvg, textToPng, watermark };
