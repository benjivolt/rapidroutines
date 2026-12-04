// Corrupted rep sequences shared by the stress benchmark and its debugging tools.
import { Pose, RepCounter } from '../src/index.js';
import { animate, rng } from '../src/synthetic.js';
import { repKeyframes } from '../src/demos.js';

const LIMBS = {
  leftArm: [11, 13, 15, 17, 19, 21],
  rightArm: [12, 14, 16, 18, 20, 22],
  leftLeg: [23, 25, 27, 29, 31],
  rightLeg: [24, 26, 28, 30, 32],
};

function gauss(r) {
  const u = Math.max(r(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

/** Full reps interleaved with shallow attempts (25 to 40% depth) that must not count. */
export function sequence(ex, r) {
  const reps = 3 + Math.floor(r() * 7);
  const speed = 0.45 + r() * 1.1;
  const frames = [];
  let shallow = 0;
  for (let i = 0; i < reps; i += 1) {
    if (r() < 0.25) {
      shallow += 1;
      frames.push(...repKeyframes(ex.id, { reps: 1, depth: 0.25 + r() * 0.15, down: speed * 0.8, up: speed * 0.8 }).slice(1));
    }
    frames.push(...repKeyframes(ex.id, { reps: 1, down: speed, up: speed * (0.6 + r() * 0.5), hold: r() * 0.3, rest: 0.2 + r() * 0.5 }).slice(i ? 1 : 0));
  }
  return { keyframes: frames, reps, shallow };
}

export function corrupt(frames, r, { noise, spikeRate, dropRate, depthNoise }) {
  const out = frames.map((f) => ({
    t: f.t,
    image: f.image.map((p) => ({ ...p })),
    world: f.world ? f.world.map((p) => ({ ...p })) : null,
  }));
  for (const f of out) {
    for (const p of f.image) {
      p.x += gauss(r) * noise;
      p.y += gauss(r) * noise;
    }
    if (f.world)
      for (const p of f.world) {
        p.x += gauss(r) * noise * 2.5;
        p.y += gauss(r) * noise * 2.5;
        p.z += gauss(r) * noise * 2.5 * depthNoise;
      }
  }
  // Spikes.
  for (let i = 0; i < out.length; i += 1) {
    if (r() >= spikeRate) continue;
    const j = 11 + Math.floor(r() * 22);
    const len = 1 + Math.floor(r() * 2);
    const dx = (r() < 0.5 ? -1 : 1) * (0.05 + r() * 0.1);
    const dy = (r() < 0.5 ? -1 : 1) * (0.05 + r() * 0.1);
    for (let k = i; k < Math.min(out.length, i + len); k += 1) {
      out[k].image[j].x += dx;
      out[k].image[j].y += dy;
      if (out[k].world) {
        out[k].world[j].x += dx * 2.8;
        out[k].world[j].y += dy * 2.8;
      }
    }
  }
  // Dropouts.
  const limbs = Object.values(LIMBS);
  for (let i = 0; i < out.length; i += 1) {
    if (r() >= dropRate) continue;
    const limb = limbs[Math.floor(r() * limbs.length)];
    const len = 3 + Math.floor(r() * 8);
    const vis = 0.2 + r() * 0.25;
    for (let k = i; k < Math.min(out.length, i + len); k += 1) {
      for (const j of limb) {
        const p = out[k].image[j];
        p.visibility = vis;
        p.x += gauss(r) * 0.012;
        p.y += gauss(r) * 0.012;
      }
    }
  }
  return out;
}

export function trial(ex, seed) {
  const r = rng(seed);
  const { keyframes, reps } = sequence(ex, r);
  const world = r() < 0.65;
  const aspect = world ? 1 : r() < 0.5 ? 16 / 9 : 1;
  const base = animate(keyframes, { world, aspect, seed, fps: r() < 0.3 ? 24 : 30 });
  const reference = new RepCounter(ex);
  for (const f of base) reference.update(new Pose(f.image, f.world, { aspect }), f.t);
  const level = {
    noise: 0.008 + r() * 0.006,
    spikeRate: 0.03,
    dropRate: 0.02,
    depthNoise: 4,
  };
  const noisy = corrupt(base, r, level);
  return { reps, reference, noisy, aspect };
}

