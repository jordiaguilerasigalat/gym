import type { Exercise } from '@/data/plan';
import type { ExerciseLog, SetLog, Workout } from '@/data/types';
import { fmtKg, fmtNum } from './format';

export type LastEntry = { log: ExerciseLog; workout: Workout };

/** Últims registres d'un exercici (el més recent primer), només amb sèries fetes. */
export function lastLogs(workouts: Workout[], exerciseId: string, n = 2): LastEntry[] {
  const out: LastEntry[] = [];
  const sorted = [...workouts].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
  for (const w of sorted) {
    const log = w.exercises.find((e) => e.exerciseId === exerciseId);
    if (log && log.sets.length > 0) out.push({ log, workout: w });
    if (out.length >= n) break;
  }
  return out;
}

export function lastLog(workouts: Workout[], exerciseId: string): LastEntry[] {
  return lastLogs(workouts, exerciseId, 2);
}

export function maxWeight(sets: SetLog[]): number {
  return sets.reduce((m, s) => Math.max(m, s.weight), 0);
}

/** 1RM estimat (fórmula d'Epley). */
export function e1rm(s: SetLog): number {
  if (s.weight <= 0 || s.reps <= 0) return 0;
  return s.reps === 1 ? s.weight : s.weight * (1 + s.reps / 30);
}

export function bestE1rm(sets: SetLog[]): number {
  return sets.reduce((m, s) => Math.max(m, e1rm(s)), 0);
}

export function volume(sets: SetLog[]): number {
  return sets.reduce((sum, s) => sum + s.weight * s.reps, 0);
}

export function formatSets(ex: Exercise, sets: SetLog[]): string {
  return sets
    .map((s) => {
      const amount = ex.kind === 'time' ? `${fmtNum(s.reps)} s` : `${fmtNum(s.reps)}`;
      return s.weight > 0 ? `${fmtNum(s.weight)}×${amount}` : amount;
    })
    .join(' · ');
}

export type Suggestion = {
  /** Pes proposat per a hui (null = cap proposta). */
  weight: number | null;
  tone: 'first' | 'up' | 'keep' | 'warn';
  text: string;
  pain: boolean;
};

const unit = (ex: Exercise) => (ex.load === 'manuelles' ? ' per mà' : '');

/** Doble progressió aplicada exercici a exercici. */
export function suggestFor(ex: Exercise, history: LastEntry[]): Suggestion {
  const last = history[0];
  if (!last) {
    return {
      weight: null,
      tone: 'first',
      text: `Primera vegada: tanteja amb tècnica neta. Inici recomanat: ${ex.start}.`,
      pain: false,
    };
  }

  const sets = last.log.sets;
  const pain = !!last.log.pain;
  const w = maxWeight(sets);
  const reps = sets.map((s) => s.reps);
  const allTop = reps.every((r) => r >= ex.repMax);
  const anyBelow = reps.some((r) => r < ex.repMin);

  if (ex.kind === 'time') {
    if (allTop) {
      return {
        weight: w || null,
        tone: 'up',
        text: `Has arribat a ${ex.repMax} s en totes les sèries: prova +5–10 s o una variant més difícil.`,
        pain,
      };
    }
    return { weight: w || null, tone: 'keep', text: 'Intenta aguantar +5 s en cada sèrie.', pain };
  }

  if (allTop) {
    if (w <= 0 || ex.increment <= 0) {
      return {
        weight: null,
        tone: 'up',
        text: `Has arribat a ${ex.repMax} reps en totes les sèries: afig pes o fes una variant més difícil.`,
        pain,
      };
    }
    const next = w + ex.increment;
    return {
      weight: next,
      tone: 'up',
      text: `Sostre del rang en totes les sèries! Puja a ${fmtKg(next)}${unit(ex)} i torna a ${ex.repMin} reps.`,
      pain,
    };
  }

  if (anyBelow) {
    const prev = history[1];
    const prevBelow =
      prev && maxWeight(prev.log.sets) === w && prev.log.sets.some((s) => s.reps < ex.repMin);
    if (prevBelow && w > 0) {
      const lower = Math.round((w * 0.9) / 0.5) * 0.5;
      return {
        weight: lower,
        tone: 'warn',
        text: `Dos dies seguits per davall de ${ex.repMin} reps amb ${fmtKg(w)}: baixa a ${fmtKg(lower)}${unit(ex)} i torna a pujar.`,
        pain,
      };
    }
    return {
      weight: w || null,
      tone: 'keep',
      text: `Mantín ${w > 0 ? fmtKg(w) + unit(ex) : 'la càrrega'} i intenta arribar a ${ex.repMin} reps en totes les sèries.`,
      pain,
    };
  }

  const target = reps.map((r) => Math.min(ex.repMax, r + 1)).join(' · ');
  return {
    weight: w || null,
    tone: 'keep',
    text: `Mantín ${w > 0 ? fmtKg(w) + unit(ex) : 'la càrrega'} i suma 1 rep on pugues. Objectiu: ${target}.`,
    pain,
  };
}

export type Record = { exerciseId: string; value: number; previous: number };

/** Rècords de 1RM estimat d'un entrenament respecte a tots els anteriors. */
export function findRecords(workout: Workout, previous: Workout[]): Record[] {
  const out: Record[] = [];
  for (const log of workout.exercises) {
    const now = bestE1rm(log.sets);
    if (now <= 0) continue;
    let before = 0;
    for (const w of previous) {
      if (w.id === workout.id) continue;
      const l = w.exercises.find((e) => e.exerciseId === log.exerciseId);
      if (l) before = Math.max(before, bestE1rm(l.sets));
    }
    if (before > 0 && now > before + 0.01) out.push({ exerciseId: log.exerciseId, value: now, previous: before });
  }
  return out;
}
