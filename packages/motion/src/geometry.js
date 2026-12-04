// Small vector helpers. Points are plain {x, y, z} objects; y grows downward (image convention),
// so "up" is -y in both normalized image space and MediaPipe world space.

export const RAD = 180 / Math.PI;

export const isPoint = (p) => !!p && Number.isFinite(p.x) && Number.isFinite(p.y);

export const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: (a.z || 0) - (b.z || 0) });
export const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: (a.z || 0) + (b.z || 0) });
export const scale = (a, k) => ({ x: a.x * k, y: a.y * k, z: (a.z || 0) * k });
export const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: ((a.z || 0) + (b.z || 0)) / 2 });
export const dot = (a, b) => a.x * b.x + a.y * b.y + (a.z || 0) * (b.z || 0);
export const norm = (a) => Math.sqrt(dot(a, a));
export const dist = (a, b) => norm(sub(a, b));
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;

/** Angle ABC in degrees (0..180), or null if any point is missing or degenerate. */
export function angleAt(a, b, c) {
  if (!isPoint(a) || !isPoint(b) || !isPoint(c)) return null;
  const ba = sub(a, b);
  const bc = sub(c, b);
  const m = norm(ba) * norm(bc);
  if (m < 1e-9) return null;
  return Math.acos(clamp(dot(ba, bc) / m, -1, 1)) * RAD;
}

/** Angle between two direction vectors in degrees. */
export function angleBetween(u, v) {
  const m = norm(u) * norm(v);
  if (m < 1e-9) return null;
  return Math.acos(clamp(dot(u, v) / m, -1, 1)) * RAD;
}

/**
 * Inclination of the segment a→b from vertical, in degrees: 0 when the segment is vertical
 * (either direction), 90 when horizontal. Uses only the x/y plane because gravity is assumed
 * to point down the image.
 */
export function inclination(a, b) {
  if (!isPoint(a) || !isPoint(b)) return null;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) return null;
  return Math.atan2(Math.abs(dx), Math.abs(dy)) * RAD;
}

/** Signed lean of a→b from vertical in the image plane: positive when b is to the +x side of a. */
export function signedLean(a, b) {
  if (!isPoint(a) || !isPoint(b)) return null;
  return Math.atan2(b.x - a.x, a.y - b.y) * RAD;
}

/**
 * Signed perpendicular offset of point p from the line a→c in the image plane, measured along
 * gravity: positive when p sits below the line (e.g. sagging hips in a plank).
 */
export function belowLine(a, c, p) {
  if (!isPoint(a) || !isPoint(c) || !isPoint(p)) return null;
  const dx = c.x - a.x;
  if (Math.abs(dx) < 1e-6) return 0;
  const t = (p.x - a.x) / dx;
  const yOnLine = a.y + t * (c.y - a.y);
  return p.y - yOnLine;
}

/** Horizontal (x/z) distance between two points; ignores height. */
export function horizontalDist(a, b, useZ = true) {
  const dx = a.x - b.x;
  const dz = useZ ? (a.z || 0) - (b.z || 0) : 0;
  return Math.sqrt(dx * dx + dz * dz);
}
