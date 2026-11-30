// Loads Baileys whether it is a CJS or an ESM build
let cache = null;
module.exports = async function loadBaileys() {
  if (cache) return cache;
  const m = await import('@whiskeysockets/baileys');
  const def = m.default;
  const base = def && typeof def === 'object' ? def : {};
  const lib = { ...base, ...m };
  lib.makeWASocket = typeof def === 'function' ? def : (base.default || m.makeWASocket || base.makeWASocket);
  if (typeof lib.makeWASocket !== 'function') throw new Error('Baileys makeWASocket not found');
  cache = lib;
  return lib;
};
