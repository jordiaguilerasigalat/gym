// Revisió mensual (cada 4 setmanes): cintura, pes, força, constància i un veredicte pensat per a
// la recomposició (quedar definit amb un pes semblant).
import type { Exercise } from '@/data/plan';
import type { AppState } from '@/data/types';
import { addDays, avgBetween } from './body';
import { daysBetween, localDateKey } from './dates';
import { bestE1rm, workSets } from './progression';

export const MONTH_DAYS = 28;
const KEY = 'mes/';

export type MonthlyVerdict = 'molt-be' | 'be' | 'menja-menys' | 'massa-rapid' | 'constancia' | 'falten-dades';

export type MonthlyReview = {
  from: string;
  to: string;
  sessions: { done: number; goal: number };
  weight: { before: number | null; now: number | null };
  waist: { before: number | null; now: number | null };
  chest: { before: number | null; now: number | null };
  /** Canvi de força (%) dels exercicis principals amb dades en els dos períodes */
  strength: { name: string; pct: number }[];
  strengthAvg: number | null;
  protein: number | null;
  steps: number | null;
  verdict: MonthlyVerdict;
  title: string;
  text: string;
};

/** Data de l'última revisió mensual feta (AAAA-MM-DD) o null. */
export function lastMonthly(state: AppState): string | null {
  const done = state.reviewsDone.filter((k) => k.startsWith(KEY)).map((k) => k.slice(KEY.length));
  return done.sort().at(-1) ?? null;
}

export const monthlyKey = (date: string) => `${KEY}${date}`;

/** Toca la revisió? Cada 4 setmanes des de l'inici (o des de l'última), si has entrenat. */
export function monthlyDue(state: AppState, today: string): boolean {
  if (!state.startDate || state.workouts.length < 4) return false;
  const since = lastMonthly(state) ?? state.startDate;
  return daysBetween(since, today) >= MONTH_DAYS;
}

const f1 = (n: number) => n.toFixed(1).replace('.', ',');

export function monthlyReview(state: AppState, today: string, mains: Exercise[], weeklyGoal: number): MonthlyReview {
  const from = addDays(today, -(MONTH_DAYS - 1));
  const prevFrom = addDays(from, -MONTH_DAYS);
  const inRange = (iso: string, a: string, b: string) => {
    const k = localDateKey(new Date(iso));
    return k >= a && k <= b;
  };
  const ws = state.workouts.filter((w) => inRange(w.finishedAt, from, today));
  const prev = state.workouts.filter((w) => inRange(w.finishedAt, prevFrom, addDays(from, -1)));
  const goal = Math.round((weeklyGoal * MONTH_DAYS) / 7);

  // Pes: mitjana de la primera setmana del període (o la setmana d'abans) contra l'última
  const wBefore = avgBetween(state.body, 'weight', addDays(from, -7), addDays(from, 6)).value;
  const wNow = avgBetween(state.body, 'weight', addDays(today, -6), today).value;
  // Cintura: l'última d'abans del període (o la primera dins) contra l'última
  const waists = state.body.filter((b) => b.waist != null && b.date <= today).sort((a, b) => a.date.localeCompare(b.date));
  const waistBefore = [...waists].reverse().find((b) => b.date < addDays(from, 7))?.waist ?? null;
  const waistNowEntry = waists.at(-1);
  const waistNow = waistNowEntry && waistNowEntry.date >= addDays(from, 7) ? waistNowEntry.waist! : null;
  // Pit: igual que la cintura
  const chests = state.body.filter((b) => b.chest != null && b.date <= today).sort((a, b) => a.date.localeCompare(b.date));
  const chestBefore = [...chests].reverse().find((b) => b.date < addDays(from, 7))?.chest ?? null;
  const chestNowEntry = chests.at(-1);
  const chestNow = chestNowEntry && chestNowEntry.date >= addDays(from, 7) ? chestNowEntry.chest! : null;

  const best = (list: typeof ws, id: string) =>
    Math.max(0, ...list.flatMap((w) => w.exercises.filter((e) => e.exerciseId === id)).map((e) => bestE1rm(workSets(e.sets))));
  const strength = mains
    .map((ex) => ({ name: ex.name, before: best(prev, ex.id), now: best(ws, ex.id) }))
    .filter((x) => x.before > 0 && x.now > 0)
    .map((x) => ({ name: x.name, pct: Math.round(((x.now - x.before) / x.before) * 100) }));
  const strengthAvg = strength.length ? strength.reduce((n, x) => n + x.pct, 0) / strength.length : null;

  const protein = avgBetween(state.body, 'protein', from, today).value;
  const steps = avgBetween(state.body, 'steps', from, today).value;

  const base = {
    from,
    to: today,
    sessions: { done: ws.length, goal },
    weight: { before: wBefore, now: wNow },
    waist: { before: waistBefore, now: waistNow },
    chest: { before: chestBefore, now: chestNow },
    strength,
    strengthAvg,
    protein,
    steps,
  };

  const waistDiff = waistBefore != null && waistNow != null ? waistNow - waistBefore : null;
  const weightDiff = wBefore != null && wNow != null ? wNow - wBefore : null;
  const chestDiff = chestBefore != null && chestNow != null ? chestNow - chestBefore : null;
  const chestUp = chestDiff != null && chestDiff >= 0.5;
  const stronger = strengthAvg != null && strengthAvg >= 2;
  const weaker = strengthAvg != null && strengthAvg <= -2;

  if (goal > 0 && ws.length < goal * 0.7)
    return {
      ...base,
      verdict: 'constancia',
      title: 'Primer, la constància',
      text: `Has fet ${ws.length} de ${goal} sessions. Abans de canviar res del menjar o del pla, l’objectiu del mes que ve és no fallar-ne cap: és el que més es nota.`,
    };
  if (waistDiff == null && weightDiff == null)
    return {
      ...base,
      verdict: 'falten-dades',
      title: 'Falten mesures',
      text: 'Per a saber si perds greix, apunta en «Cos» el pes 2–3 vegades per setmana i la cintura una vegada per setmana (en dejú, a l’altura del melic).',
    };
  // Massa ràpid: baixar més de ~2 kg al mes perdent força és perdre múscul
  if (weightDiff != null && weightDiff < -2.2 && weaker)
    return {
      ...base,
      verdict: 'massa-rapid',
      title: 'Baixes massa ràpid',
      text: `Has baixat ${f1(-weightDiff)} kg i perds força: és probable que estigues perdent múscul. Menja una mica més (150–200 kcal/dia, millor en hidrats al voltant de l’entrenament) i mantín la proteïna.`,
    };
  if (waistDiff != null && waistDiff <= -0.5)
    return stronger || strengthAvg == null
      ? {
          ...base,
          verdict: 'molt-be',
          title: 'Vas molt bé 💪',
          text: `La cintura baixa (${f1(waistDiff)} cm)${chestUp ? ` i el pit puja (+${f1(chestDiff!)} cm)` : stronger ? ' i la força puja' : ''}: perds greix i guanyes múscul. No canvies res.`,
        }
      : {
          ...base,
          verdict: 'be',
          title: 'Vas bé',
          text: `La cintura baixa (${f1(waistDiff)} cm), però la força no puja. Revisa que arribes a la proteïna, que dormes 7 h o més i que apures les sèries (1–2 repeticions en recambra).`,
        };
  if ((waistDiff != null && waistDiff >= 0.5) || (waistDiff == null && weightDiff != null && weightDiff >= 0.8))
    return {
      ...base,
      verdict: 'menja-menys',
      title: 'Estàs guanyant una mica de greix',
      text: `${waistDiff != null ? `La cintura puja (+${f1(waistDiff)} cm)` : `El pes puja (+${f1(weightDiff!)} kg)`}. Menja una mica menys: 200–300 kcal/dia (per exemple, sense begudes amb sucre ni repetir de plat), i mantín la proteïna.`,
    };
  // Cintura quieta
  return stronger
    ? {
        ...base,
        verdict: 'menja-menys',
        title: 'Guanyes força, però la panxa no baixa',
        text: 'La força puja però la cintura no es mou. Per a quedar definit cal un xicotet dèficit: menja 150–200 kcal/dia menys (per exemple, una peça de pa o un refresc menys) i mantín la proteïna.',
      }
    : {
        ...base,
        verdict: 'menja-menys',
        title: 'Tot està quiet',
        text: 'Ni la cintura ni la força es mouen. Dos canvis: apura més les sèries (que et queden 1–2 repeticions, no 3–4) i menja 150–200 kcal/dia menys.',
      };
}
