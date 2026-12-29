// Produces a deterministic, Firestore-safe document key fragment for any mantra text
// (including Unicode / Devanagari scripts and long phrases).
export function getMantraSlug(mantra) {
  const normalized = String(mantra || '')
    .trim()
    .toLowerCase();
  // FNV-1a 64-bit-like dual 32-bit hash for collision resistance without external deps
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < normalized.length; i += 1) {
    const c = normalized.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hex =
    ((h1 >>> 0).toString(16).padStart(8, '0')) +
    ((h2 >>> 0).toString(16).padStart(8, '0'));
  const asciiPrefix = normalized
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  return asciiPrefix ? `${asciiPrefix}-${hex}` : `m-${hex}`;
}
