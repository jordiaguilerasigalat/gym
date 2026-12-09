import type { Workout } from '@/data/types';

/**
 * Sessions amb què comparar-ne una: l'anterior del mateix dia del pla i la més pròxima a 4 setmanes abans
 * (entre 3 i 6 setmanes; si no n'hi ha, null).
 */
export function compareTargets(w: Workout, all: Workout[]): { prev: Workout | null; month: Workout | null } {
  const same = all
    .filter((o) => o.id !== w.id && !w.extra && !o.extra && o.dayKey === w.dayKey && o.finishedAt < w.finishedAt)
    .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
  const prev = same[0] ?? null;
  const t = new Date(w.finishedAt).getTime();
  const days = (o: Workout) => (t - new Date(o.finishedAt).getTime()) / 86_400_000;
  const month =
    same
      .filter((o) => days(o) >= 21 && days(o) <= 42)
      .sort((a, b) => Math.abs(days(a) - 28) - Math.abs(days(b) - 28))[0] ?? null;
  return { prev, month };
}
