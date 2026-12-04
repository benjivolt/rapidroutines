/**
 * Plain-text session context for the "Ask about this set" coach. Only numbers and labels the
 * engine measured go in; no video and no personal details. Kept short so it fits a small model
 * prompt and stays cheap.
 */
const MAX = 2400;

const r0 = (v) => (v == null ? 'n/a' : Math.round(v));
const pc = (v) => (v == null ? 'n/a' : `${Math.round(v * 100)}%`);

export function repContext(s, debrief, history = []) {
  const reps = (s.repDetails ?? []).filter((r) => !r.paired);
  const lines = [
    `Tool: RepBot. Exercise: ${s.name}. Reps counted: ${s.reps}. Attempts not deep enough: ${s.partials}. Set score: ${r0(s.score)}/100.`,
    `Per rep (number: score, depth % of full range, lift speed, faults): ${reps
      .map((r) => `${r.n}${r.side ? r.side[0] : ''}: ${r.score}, ${pc(r.depth)}, ${r.speed ?? 'n/a'}${r.faults.length ? `, ${r.faults.join('+')}` : ''}`)
      .join('; ')}.`,
    `Tempo: ${s.tempo?.down ?? 'n/a'} s lowering, ${s.tempo?.up ?? 'n/a'} s lifting. Speed loss across the set: ${pc(s.speed?.loss)}.`,
    `Rep-to-rep consistency: ${pc(s.consistency)}. Camera confidence: ${pc(s.confidence)}. Camera view: ${s.view?.seen ?? 'n/a'} (best: ${s.view?.expected ?? 'n/a'}).`,
  ];
  if (s.bySide?.left) lines.push(`Left: ${s.bySide.left.reps} reps, score ${r0(s.bySide.left.score)}. Right: ${s.bySide.right?.reps} reps, score ${r0(s.bySide.right?.score)}.`);
  if (s.faults?.length) lines.push(`Fault totals: ${s.faults.map((f) => `${f.id} on ${f.count} reps ("${f.cue}")`).join('; ')}.`);
  lines.push(...debriefLines(debrief));
  if (history.length) {
    lines.push(
      `Earlier sessions of this exercise (oldest first): ${history
        .slice(-4)
        .map((h) => `${new Date(h.t).toISOString().slice(0, 10)} ${h.reps} reps, score ${r0(h.score)}, depth ${pc(h.depth)}`)
        .join('; ')}.`,
    );
  }
  return clip(lines);
}

export function holdContext(s, debrief, history = []) {
  const lines = [
    `Tool: HoldBot. Hold: ${s.name}. Time that counted: ${s.seconds} s. Longest unbroken stretch: ${s.bestStreak} s. Target: ${s.target ?? 'none'} s. Score: ${r0(s.score)}/100. Steadiness: ${pc(s.steadiness)}. Level: ${s.levelLabel ?? 'n/a'}.`,
    `Breaks: ${s.breaks?.length ? s.breaks.map((b) => `at ${b.at} s (${b.label})`).join('; ') : 'none'}.`,
    `Time out of position per check: ${s.faults?.length ? s.faults.map((f) => `${f.label} ${f.seconds} s`).join('; ') : 'none'}.`,
    ...debriefLines(debrief),
  ];
  if (history.length) lines.push(`Earlier holds: ${history.slice(-4).map((h) => `${new Date(h.t).toISOString().slice(0, 10)} ${h.seconds} s`).join('; ')}.`);
  return clip(lines);
}

export function scanContext(scan, debrief, previous = null) {
  const lines = [
    `Tool: Mobility Scan. Overall score: ${scan.overall}/100.`,
    `Tests: ${Object.entries(scan.tests ?? {})
      .map(([id, t]) => `${id} ${t.value ?? 'n/a'} (${t.rating ?? 'n/a'}${t.best?.left != null ? `, left ${t.best.left}, right ${t.best.right}` : ''})`)
      .join('; ')}.`,
    ...debriefLines(debrief),
  ];
  if (previous?.tests) lines.push(`Previous scan: ${Object.entries(previous.tests).map(([id, t]) => `${id} ${t.value ?? 'n/a'}`).join('; ')}.`);
  return clip(lines);
}

function debriefLines(d) {
  if (!d) return [];
  const out = [`On-device debrief: ${d.headline}.`];
  for (const f of d.findings ?? []) out.push(`- ${f.title}. ${f.detail}`.trim());
  if (d.focus?.text) out.push(`Focus given: ${d.focus.text}`);
  if (d.next?.text) out.push(`Next set given: ${d.next.text}`);
  return out;
}

const clip = (lines) => {
  const text = lines.join('\n');
  return text.length > MAX ? `${text.slice(0, MAX - 1)}…` : text;
};

/** Questions offered under a debrief, drawn from its findings so each one has data behind it. */
export function suggestedQuestions(debrief, tool) {
  const q = [];
  for (const f of debrief?.findings ?? []) {
    if (f.id === 'formBreak') q.push(f.reps?.[0] ? `Why did my form break at rep ${f.reps[0]}?` : 'Why did my form break down?');
    else if (f.id === 'habit') q.push('How do I fix that habit?');
    else if (f.id === 'depth' && f.kind === 'fix') q.push('Why am I not reaching full depth?');
    else if (f.id === 'speed' && f.kind === 'info') q.push('What does the speed drop mean for my next set?');
    else if (f.id === 'sides') q.push('How do I even out my weaker side?');
    else if (f.id === 'break') q.push('What made my hold break?');
    else if (f.id === 'limit') q.push('What should I stretch first?');
    if (q.length >= 2) break;
  }
  q.push(tool === 'scan' ? 'How long until this improves?' : 'What should my next session look like?');
  return [...new Set(q)].slice(0, 3);
}
