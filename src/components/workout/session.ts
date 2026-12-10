import { getExercise, type Exercise } from '@/data/plan';
import type { ActiveWorkout, DraftExercise, DraftSet, PlateSettings, Workout } from '@/data/types';
import { draftToLog } from '@/data/draft';
import { loadCap } from '@/data/today';
import { fmtKg, fmtNum } from '@/logic/format';
import { bestEverE1rm, e1rm, suggestFor, type LastEntry, workSets } from '@/logic/progression';

export type Pos = { ex: number; set: number };

const pending = (e: DraftExercise) => (e.skipped ? -1 : e.sets.findIndex((s) => !s.done));
const doneCount = (e: DraftExercise) => e.sets.filter((s) => s.done).length;

/**
 * Següent sèrie pendent: la de l'exercici triat a mà o, si no, la primera seguint l'ordre del pla. En una superserie s'alternen els exercicis del grup:
 * es tria el que porta menys sèries fetes.
 */
export function findCurrent(a: ActiveWorkout): Pos | null {
  // Exercici triat a mà: mentre li queden sèries, és el que toca
  if (a.focus != null && a.exercises[a.focus]) {
    const j = pending(a.exercises[a.focus]);
    if (j >= 0) return { ex: a.focus, set: j };
  }
  for (let i = 0; i < a.exercises.length; i++) {
    const e = a.exercises[i];
    const j = pending(e);
    if (j < 0) continue;
    if (!e.group) return { ex: i, set: j };
    let best = i;
    for (let k = i + 1; k < a.exercises.length && a.exercises[k].group === e.group; k++) {
      if (pending(a.exercises[k]) >= 0 && doneCount(a.exercises[k]) < doneCount(a.exercises[best])) best = k;
    }
    return { ex: best, set: pending(a.exercises[best]) };
  }
  return null;
}

/** Posició de la sèrie entre les de treball (sense escalfament). */
export function workIndex(sets: DraftSet[], setIdx: number): number {
  return sets.slice(0, setIdx).filter((s) => s.kind !== 'warmup').length;
}

/** Repeticions proposades per a una sèrie (les de l'últim dia, o el mínim si toca pujar pes). */
export function targetReps(ex: Exercise, history: LastEntry[], sets: DraftSet[], setIdx: number): string {
  const set = sets[setIdx];
  if (set?.kind === 'warmup') return set.reps || '8';
  const s = suggestFor(ex, history);
  // Puja de pes → torna al mínim de repeticions. Si ja estàs al màxim de pes que tens (p. ex. manuelles de 14 kg), es progressa en repeticions
  const cap = loadCap(ex);
  if (s.tone === 'up' && s.weight != null && (cap == null || s.weight <= cap)) return String(ex.repMin);
  const last = history[0] ? workSets(history[0].log.sets) : [];
  const k = workIndex(sets, setIdx);
  const prev = last[k]?.reps ?? last.at(-1)?.reps;
  return String(prev ?? ex.repMin);
}

/** Etiqueta curta de la sèrie: número, o E (escalfament), D (descendent), F (fallo). */
export function setTag(sets: DraftSet[], i: number): string {
  const s = sets[i];
  if (s.kind === 'warmup') return 'E';
  if (s.kind === 'drop') return 'D';
  if (s.kind === 'failure') return 'F';
  return String(workIndex(sets, i) + 1);
}

/** Text del rècord si la sèrie acabada de fer supera el millor 1RM estimat. */
export function livePr(a: ActiveWorkout, exIdx: number, setIdx: number, workouts: Workout[]): string | null {
  const draft = a.exercises[exIdx];
  const ex = getExercise(draft.exerciseId);
  const set = draft.sets[setIdx];
  if (!ex || ex.kind !== 'reps' || set.kind === 'warmup' || set.kind === 'drop') return null;
  const log = draftToLog(set, !!draft.splitSides);
  const now = e1rm(log);
  if (now <= 0) return null;
  let before = bestEverE1rm(workouts, ex.id);
  if (before <= 0) return null; // primera vegada: no és un rècord encara
  draft.sets.forEach((s, j) => {
    if (j !== setIdx && s.done && s.kind !== 'warmup' && s.kind !== 'drop') before = Math.max(before, e1rm(draftToLog(s, !!draft.splitSides)));
  });
  if (now <= before + 0.01) return null;
  return `🏆 Rècord en ${ex.name}: ${fmtKg(log.weight)} × ${fmtNum(log.reps)} (1RM estimat ${fmtNum(Math.round(now * 10) / 10)} kg, abans ${fmtNum(Math.round(before * 10) / 10)})`;
}

export function fmtClock(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export type { PlateSettings };
