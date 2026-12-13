// Mode genoll delicat: seguiment de com respon el genoll després dels dies de cames.
import type { Exercise, Muscle } from '@/data/plan';
import type { Workout } from '@/data/types';

/** Els exercicis on el genoll treballa més (es dobleguen amb càrrega). */
export const KNEE_MUSCLES: Muscle[] = ['Quàdriceps'];

export const KNEE_CUE = '🦵 Genoll: baixa només fins on no molesta, sense rebots i amb el genoll en la línia del peu.';

export const KNEE_OPTIONS: { v: 0 | 1 | 2; label: string }[] = [
  { v: 0, label: '👍 Bé' },
  { v: 1, label: '😐 Una mica carregat' },
  { v: 2, label: '⚠️ Ha molestat' },
];

/** Com va anar el genoll l'última vegada que el vas valorar (null si no n'hi ha cap). */
export function lastKnee(workouts: Workout[]): { v: 0 | 1 | 2; date: string } | null {
  const w = [...workouts].filter((x) => x.knee != null).sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))[0];
  return w ? { v: w.knee!, date: w.finishedAt } : null;
}

/** La sessió ha tingut exercicis que carreguen el genoll? */
export function loadsKnee(ex: Exercise | undefined, muscleOf: (id: string) => Muscle | undefined): boolean {
  if (!ex) return false;
  const m = ex.muscle ?? muscleOf(ex.id);
  return !!m && KNEE_MUSCLES.includes(m);
}

/** Si l'última vegada el genoll va molestar: un 10 % menys en els exercicis que el carreguen. */
export function kneeEase(weight: number, increment: number): number {
  const step = increment > 0 ? increment : 1;
  return Math.max(0, Math.floor((weight * 0.9) / step) * step);
}
