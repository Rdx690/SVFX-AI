const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const has = (p) => fs.existsSync(path.join(__dirname, 'node_modules', p));
const log = (m) => console.log(`\nSOURAJITVFX  >>  ${m}\n`);
require('./health');
const npm = (args, opts = {}) => execSync(`npm install --no-audit --no-fund ${args}`, { stdio: 'inherit', cwd: __dirname, ...opts });

// ---- 1. core packages (bot cannot start without these) ----
if (!has('@whiskeysockets') || !has('pino')) {
  log('Installing packages...');
  try { npm('--legacy-peer-deps'); }
  catch {
    log('First install failed, retrying with --force ...');
    try { npm('--legacy-peer-deps --force'); }
    catch {
      log('Install failed. Check that the server has Node 20+ and git installed, then restart.');
      process.exit(1);
    }
  }
}

// ---- 2. sticker / media packages (auto-installed, never fatal) ----
const systemFfmpeg = () => { try { return spawnSync('ffmpeg', ['-version']).status === 0; } catch { return false; } };
const missing = [];
if (!has('@ffmpeg-installer') && !has('ffmpeg-static') && !systemFfmpeg()) missing.push('@ffmpeg-installer/ffmpeg');
if (!has('sharp')) missing.push('sharp');

for (const pkg of missing) {
  log(`Installing ${pkg} (needed for stickers) ...`);
  try { npm(`${pkg} --legacy-peer-deps`); }
  catch { log(`Could not install ${pkg}. Sticker features may be limited; the bot will still run.`); }
}

require('./main');
