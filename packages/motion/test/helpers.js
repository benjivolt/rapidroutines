import { Pose, RepCounter, getExercise, HoldJudge, HOLD_BY_ID } from '../src/index.js';
import { animate } from '../src/synthetic.js';
import { repKeyframes } from '../src/demos.js';

/** Run a rep counter over frames and collect what it reported. */
export function runCounter(id, frames, { aspect = 1 } = {}) {
  const counter = new RepCounter(getExercise(id));
  const events = [];
  let last;
  for (const f of frames) {
    last = counter.update(new Pose(f.image, f.world, { aspect }), f.t);
    events.push(...last.events);
  }
  return { counter, events, last, summary: counter.summary() };
}

export function simulate(id, repOpts = {}, animOpts = {}) {
  return animate(repKeyframes(id, repOpts), animOpts);
}

export function runHold(id, pose, seconds = 3, animOpts = {}) {
  const judge = new HoldJudge(HOLD_BY_ID[id]);
  const frames = animate([{ pose, hold: seconds }], animOpts);
  let last;
  const events = [];
  for (const f of frames) {
    last = judge.update(new Pose(f.image, f.world), f.t);
    events.push(...last.events);
  }
  return { judge, last, events, summary: judge.summary() };
}

export const cues = (events) => events.filter((e) => e.type === 'cue').map((e) => e.id);
