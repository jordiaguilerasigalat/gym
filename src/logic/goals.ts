// Objectius personals: valor actual i percentatge fet.
import type { AppState, Goal, GoalKind } from '@/data/types';
import { addDays, avgBetween } from './body';
import { workSets } from './progression';

export const GOAL_LABEL: Record<GoalKind, string> = {
  lift: 'Marca en un exercici',
  bodyweight: 'Pes corporal',
  waist: 'Cintura',
  walkKm: 'Km caminats per setmana',
};
export const GOAL_UNIT: Record<GoalKind, string> = { lift: 'kg', bodyweight: 'kg', waist: 'cm', walkKm: 'km' };

/** Valor actual d'un objectiu (null si encara no hi ha dades). */
export function goalValue(kind: GoalKind, state: AppState, today: string, exerciseId?: string): number | null {
  switch (kind) {
    case 'lift': {
      let best = 0;
      for (const w of state.workouts)
        for (const e of w.exercises)
          if (e.exerciseId === exerciseId) for (const s of workSets(e.sets)) if (s.reps > 0 && s.weight > best) best = s.weight;
      return best > 0 ? best : null;
    }
    case 'bodyweight': {
      // Mitjana de 7 dies (si no n'hi ha, l'últim pes apuntat)
      const avg = avgBetween(state.body, 'weight', addDays(today, -6), today).value;
      if (avg != null) return Math.round(avg * 10) / 10;
      const last = [...state.body].reverse().find((b) => b.weight != null && b.date <= today);
      return last?.weight ?? null;
    }
    case 'waist': {
      const last = [...state.body].reverse().find((b) => b.waist != null && b.date <= today);
      return last?.waist ?? null;
    }
    case 'walkKm': {
      const from = addDays(today, -6);
      return Math.round(state.activities.filter((a) => a.typeId === 'caminar' && a.date >= from && a.date <= today).reduce((n, a) => n + (a.km ?? 0), 0) * 10) / 10;
    }
  }
}

/** De 0 a 1. Si l'objectiu és baixar (pes, cintura), compta el que has baixat des de l'inici. */
export function goalProgress(g: Goal, current: number | null): number {
  if (current == null) return 0;
  const start = g.start ?? (g.kind === 'lift' || g.kind === 'walkKm' ? 0 : current);
  const down = g.target < start;
  const span = Math.abs(g.target - start);
  if (span === 0) return down ? (current <= g.target ? 1 : 0) : current >= g.target ? 1 : 0;
  const done = down ? start - current : current - start;
  return Math.max(0, Math.min(1, done / span));
}
