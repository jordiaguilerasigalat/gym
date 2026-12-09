import { getDays } from '@/data/plan';
import type { AppState, BodyEntry } from '@/data/types';
import { daysBetween, localDateKey } from './dates';
import { bestE1rm } from './progression';
import { exerciseSeries } from './stats';

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return localDateKey(new Date(y, m - 1, d + n));
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** Mitjana d'un camp en els dies [from, to] (inclosos). */
export function avgBetween(body: BodyEntry[], field: 'weight' | 'waist' | 'steps' | 'sleep' | 'protein', from: string, to: string) {
  const vals = body.filter((b) => b.date >= from && b.date <= to && b[field] != null).map((b) => b[field] as number);
  return { value: avg(vals), n: vals.length };
}

export type WeightStats = {
  latest?: BodyEntry;
  avg7: number | null;
  n7: number;
  prevAvg7: number | null;
  /** kg per setmana (mitjana d'esta setmana − l'anterior) */
  weeklyChange: number | null;
};

export function weightStats(body: BodyEntry[], today: string): WeightStats {
  const withW = body.filter((b) => b.weight != null && b.date <= today);
  const cur = avgBetween(body, 'weight', addDays(today, -6), today);
  const prev = avgBetween(body, 'weight', addDays(today, -13), addDays(today, -7));
  return {
    latest: withW[withW.length - 1],
    avg7: cur.value,
    n7: cur.n,
    prevAvg7: prev.value,
    weeklyChange: cur.value != null && prev.value != null && cur.n >= 2 && prev.n >= 2 ? cur.value - prev.value : null,
  };
}

/** Mitjana mòbil de 7 dies per a cada dia amb pes (és la dada que compta, no el pes d'un dia). */
export function rollingWeight(body: BodyEntry[]): { date: string; value: number }[] {
  return body
    .filter((b) => b.weight != null)
    .map((b) => ({ date: b.date, value: avgBetween(body, 'weight', addDays(b.date, -6), b.date).value! }));
}

export function blockDay(startDate: string | null, today: string): number | null {
  return startDate ? daysBetween(startDate, today) + 1 : null;
}

const WAIST_DAYS = [1, 15, 29];

/** Toca mesurar la cintura? (dies 1, 15 i 29 del bloc, amb 2 dies de marge) */
export function waistDue(state: AppState, today: string): number | null {
  const day = blockDay(state.startDate, today);
  if (day == null || !state.startDate) return null;
  for (const d of WAIST_DAYS) {
    if (day >= d && day <= d + 2) {
      const from = addDays(state.startDate, d - 1);
      const to = addDays(state.startDate, d + 1);
      const done = state.body.some((b) => b.waist != null && b.date >= from && b.date <= to);
      return done ? null : d;
    }
  }
  return null;
}

/** Compara les últimes sessions dels 3 exercicis principals de cada dia. */
export function strengthTrend(state: AppState): { up: number; down: number } {
  let up = 0;
  let down = 0;
  for (const day of getDays()) {
    for (const ex of day.exercises.slice(0, 3)) {
      const s = exerciseSeries(state.workouts, ex.id);
      if (s.length < 2) continue;
      const a = bestE1rm(s[s.length - 2].sets);
      const b = bestE1rm(s[s.length - 1].sets);
      if (a <= 0 || b <= 0) continue;
      if (b > a * 1.02) up++;
      else if (b < a * 0.98) down++;
    }
  }
  return { up, down };
}

export type Review = {
  key: string;
  day: number;
  done: boolean;
  verdict: 'baixa' | 'puja' | 'mantin' | 'falten-dades';
  kcalDelta: number;
  lines: string[];
  text: string;
};

const REVIEW_DAYS = [15, 29];

/** Revisió del dia 15 (i 29): ajust de calories segons pes, cintura i força. */
export function currentReview(state: AppState, today: string): Review | { pending: true; daysLeft: number } | null {
  const day = blockDay(state.startDate, today);
  if (day == null || !state.startDate) return null;
  const reviewDay = [...REVIEW_DAYS].reverse().find((d) => day >= d);
  if (!reviewDay) return { pending: true, daysLeft: 15 - day };
  const key = `${state.startDate}/${reviewDay}`;
  const done = state.reviewsDone.includes(key);

  const start = state.startDate;
  const w0 = avgBetween(state.body, 'weight', start, addDays(start, 6));
  const w1 = avgBetween(state.body, 'weight', addDays(today, -6), today);
  const ws = weightStats(state.body, today);
  const waists = state.body.filter((b) => b.waist != null && b.date <= today);
  const waist0 = waists[0]?.waist;
  const waist1 = waists.length > 1 ? waists[waists.length - 1].waist : undefined;
  const strength = strengthTrend(state);
  const strengthDown = strength.down >= 2 && strength.down > strength.up;

  const lines: string[] = [];
  const f1 = (n: number) => n.toFixed(1).replace('.', ',');
  if (w0.value != null && w1.value != null) lines.push(`Pes mitjà: ${f1(w0.value)} → ${f1(w1.value)} kg`);
  if (ws.weeklyChange != null) lines.push(`Ritme: ${ws.weeklyChange > 0 ? '+' : ''}${f1(ws.weeklyChange)} kg/setmana`);
  if (waist0 != null && waist1 != null) lines.push(`Cintura: ${f1(waist0)} → ${f1(waist1)} cm`);
  lines.push(`Força (exercicis principals): ${strength.up} pugen, ${strength.down} baixen`);

  if (w0.n < 2 || w1.n < 2) {
    return {
      key, day: reviewDay, done, verdict: 'falten-dades', kcalDelta: 0, lines,
      text: 'Falten pesades per a fer la revisió: necessites almenys 2 pesos en la primera setmana i 2 en l’última.',
    };
  }

  const diff = w1.value! - w0.value!;
  const waistDiff = waist0 != null && waist1 != null ? waist1 - waist0 : null;
  const rate = ws.weeklyChange;

  if (rate != null && rate < -0.5 && strengthDown) {
    return {
      key, day: reviewDay, done, verdict: 'puja', kcalDelta: 175, lines,
      text: 'Baixes més de 0,5 kg/setmana i estàs perdent força: puja 150–200 kcal/dia.',
    };
  }
  if (diff > -0.2 && (waistDiff == null || waistDiff > -0.5)) {
    return {
      key, day: reviewDay, done, verdict: 'baixa', kcalDelta: -175, lines,
      text: 'El pes mitjà i la cintura no es mouen: baixa 150–200 kcal/dia.',
    };
  }
  return {
    key, day: reviewDay, done, verdict: 'mantin', kcalDelta: 0, lines,
    text:
      rate != null && rate < -0.5
        ? 'Baixes ràpid però la força aguanta: mantín les calories i vigila-ho.'
        : 'Vas bé: mantín les calories i segueix igual.',
  };
}

export const MACROS = {
  protein: '150–175 g',
  fat: '60–80 g',
};

/** Hidrats aproximats per a l'objectiu de calories (amb 165 g de proteïna i 70 g de greix). */
export function carbsFor(kcal: number): number {
  return Math.max(0, Math.round((kcal - 165 * 4 - 70 * 9) / 4 / 5) * 5);
}

export const MIN_KCAL = 1800;

/** Com repartir els menjars al voltant de l'entrenament (servix per a qualsevol horari). */
export const TIMING = [
  '2–3 h abans d’entrenar: el menjar amb més hidrats (civada, pa, arròs o fruita) + proteïna.',
  'Si tens gana just abans: 1 fruita o 1 iogurt, res més.',
  'Després d’entrenar (en 1–2 h): la ració d’hidrats més gran del dia i 40 g de proteïna.',
  'Caminada de 6–7 km: és el teu cardio, no en cal més. El dia de cames, a ritme suau.',
  'Proteïna repartida en 4 menjars de 35–45 g; al sopar, proteïna i verdura amb hidrats moderats.',
];

export const MENU = [
  { meal: 'Desdejuni', text: '250 g de iogurt grec desnatat o skyr + 60 g de civada + 1 peça de fruita + 15 g de nous.' },
  {
    meal: 'Dinar',
    text: '½ plat de verdura + 180–200 g de pit de pollastre (en cru) + 80 g d’arròs o pasta (en sec) + 1 cullerada d’oli d’oliva.',
  },
  { meal: 'Berenar', text: '2 torrades integrals + 100 g de gall dindi cuit (>85 % carn) o 2 llandes de tonyina al natural + 1 fruita.' },
  { meal: 'Sopar', text: '½ plat de verdura + 200 g de lluç o salmó + 250–300 g de creïlla al forn o bullida (si sopes salmó, sense oli extra).' },
];

/** Menús alternatius (mateixes calories i proteïna aproximades que el menú base). */
export const MENU_ALTS: { name: string; meals: { meal: string; text: string }[] }[] = [
  {
    name: 'Menú 2 · Amb ous i llegums',
    meals: [
      { meal: 'Desdejuni', text: 'Truita de 2 ous + 3 clares, 2 torrades integrals amb tomaca i 1 fruita.' },
      { meal: 'Dinar', text: 'Amanida gran + 250 g de cigrons o llentilles cuits amb 120 g de tonyina o pollastre + 1 cullerada d’oli.' },
      { meal: 'Berenar', text: '200 g de formatge fresc batut (0 %) + 30 g de civada + 1 fruita.' },
      { meal: 'Sopar', text: 'Verdura a la planxa + 200 g de gall dindi o sípia + 60 g de pa integral.' },
    ],
  },
  {
    name: 'Menú 3 · Ràpid (sense cuinar gaire)',
    meals: [
      { meal: 'Desdejuni', text: 'Skyr (250 g) + 40 g de cereals integrals sense sucre + 1 plàtan.' },
      { meal: 'Dinar', text: 'Arròs de microones (125 g) + 2 llandes de tonyina al natural + verdura congelada saltejada.' },
      { meal: 'Berenar', text: 'Entrepà integral (80 g) amb 100 g de pernil o gall dindi + 1 fruita.' },
      { meal: 'Sopar', text: 'Truita de 2 ous amb espinacs + 150 g de salmó o lluç congelat al forn + creïlla de microones.' },
    ],
  },
];

/** Llista de la compra per a una setmana del menú base (aprox., 1 persona). */
export const SHOPPING: { group: string; items: string[] }[] = [
  { group: 'Proteïna', items: ['1,3 kg de pit de pollastre', '1,4 kg de lluç o salmó', '700 g de gall dindi cuit', '1,7 kg de iogurt grec desnatat o skyr', '12 ous'] },
  { group: 'Hidrats', items: ['500 g de civada', '600 g d’arròs o pasta', '2 kg de creïlles', '1 pa integral de motle'] },
  { group: 'Fruita i verdura', items: ['14 peces de fruita', 'Verdura per a 14 mitjos plats (bròquil, mongeta, carabasseta, amanida…)'] },
  { group: 'Altres', items: ['Oli d’oliva verge extra', '100 g de nous', 'Tonyina al natural (de reserva)', 'Espècies i llima per a donar sabor'] },
];

export const SWAPS = [
  'Pasta → llegums cuits',
  'Pollastre → ous o vedella magra',
  'Creïlla → pa integral',
  'Fregits → forn o fregidora d’aire',
  'Dies d’entrenament: concentra més hidrats abans i després d’entrenar.',
];
