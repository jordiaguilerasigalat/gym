// Redisseny de la setmana: si una setmana vas més o menys dies dels del pla, es reparteix
// el que queda tenint en compte el que ja has fet (com ho faria un entrenador).
import type { Exercise, Muscle } from '@/data/plan';
import type { Workout } from '@/data/types';
import { workSets } from './progression';

export type WeekSession = { exercises: Exercise[]; muscles: Muscle[] };

export type WeekPlan = {
  /** Sessions que falten esta setmana, ja repartides */
  sessions: WeekSession[];
  /** Sèries que falten per múscul per a arribar a l'objectiu setmanal */
  deficit: Partial<Record<Muscle, number>>;
  doneSessions: number;
  /** Exercicis principals que no han cabut (es perden esta setmana) */
  leftOut: string[];
  /** Accessoris que no han cabut */
  leftOutAccessories: number;
};

const MAX_EXERCISES = 8;
const MAX_SETS = 24; // ≈ 75 min

/**
 * days: dies del pla (cada un amb els seus exercicis), com si es feren tots una vegada a la setmana.
 * done: sessions ja fetes esta setmana. wanted: sessions que vols fer en total esta setmana.
 */
export function planRestOfWeek(
  days: { exercises: Exercise[] }[],
  done: Workout[],
  wanted: number,
  muscleOf: (id: string) => Muscle | undefined,
): WeekPlan {
  const remaining = Math.max(0, wanted - done.length);
  const target = new Map<Muscle, number>();
  for (const d of days) for (const e of d.exercises) {
    const m = e.muscle ?? muscleOf(e.id);
    if (m) target.set(m, (target.get(m) ?? 0) + e.sets);
  }
  const doneIds = new Set<string>();
  const deficit = new Map(target);
  for (const w of done) for (const e of w.exercises) {
    const n = workSets(e.sets).length;
    if (!n) continue;
    doneIds.add(e.exerciseId);
    const m = muscleOf(e.exerciseId);
    if (m && deficit.has(m)) deficit.set(m, Math.max(0, deficit.get(m)! - n));
  }
  const deficitObj = Object.fromEntries([...deficit].filter(([, v]) => v > 0)) as Partial<Record<Muscle, number>>;
  if (remaining === 0) return { sessions: [], deficit: deficitObj, doneSessions: done.length, leftOut: [], leftOutAccessories: 0 };

  // Exercicis per fer: primer els principals (en l'ordre del pla, alternant dies), després els accessoris
  const seen = new Set<string>();
  const pool: Exercise[] = [];
  const maxLen = Math.max(...days.map((d) => d.exercises.length));
  for (const accessory of [false, true]) {
    for (let i = 0; i < maxLen; i++) {
      for (const d of days) {
        const e = d.exercises[i];
        if (!e || !!e.accessory !== accessory || seen.has(e.id) || doneIds.has(e.id)) continue;
        seen.add(e.id);
        pool.push(e);
      }
    }
  }

  // Si queden menys sessions de les del pla, es prioritzen els principals; els accessoris només si hi ha lloc
  const planned = days.length - done.length;
  const compress = remaining < planned;
  const sessions: { exercises: Exercise[]; sets: number }[] = Array.from({ length: remaining }, () => ({ exercises: [], sets: 0 }));
  const leftOut: string[] = [];
  let leftOutAccessories = 0;
  const left = new Map(deficit);

  const sameMuscle = (list: Exercise[], m: Muscle | undefined) => list.filter((e) => (e.muscle ?? muscleOf(e.id)) === m).length;

  for (const ex of pool) {
    const m = ex.muscle ?? muscleOf(ex.id);
    const need = m ? (left.get(m) ?? 0) : 0;
    // Accessori d'un múscul que ja està cobert: no cal
    if (ex.accessory && need <= 0) continue;
    if (!ex.accessory && need <= 0 && compress) continue;
    const sets = ex.sets;
    // La sessió amb menys feina on encara càpiga i que no tinga ja 2 exercicis del mateix múscul
    const fits = sessions
      .map((s, i) => ({ s, i }))
      .filter(({ s }) => s.exercises.length < MAX_EXERCISES && s.sets + sets <= MAX_SETS)
      .filter(({ s }) => s.exercises.filter((e) => (e.muscle ?? muscleOf(e.id)) === m).length < 2)
      // Primer, la sessió que encara no té eixe múscul (cada patró en un dia diferent); després, la menys plena
      .sort((a, b) => sameMuscle(a.s.exercises, m) - sameMuscle(b.s.exercises, m) || a.s.sets - b.s.sets || a.i - b.i);
    if (!fits.length) {
      if (ex.accessory) leftOutAccessories++;
      else leftOut.push(ex.name);
      continue;
    }
    fits[0].s.exercises.push({ ...ex, sets });
    fits[0].s.sets += sets;
    if (m) left.set(m, need - sets);
  }

  // Si sobren sessions (vas més dies), es reparteixen els exercicis perquè cap quede massa curta
  for (const s of sessions) {
    if (s.exercises.length >= 3) continue;
    const donor = [...sessions].sort((a, b) => b.exercises.length - a.exercises.length)[0];
    while (s.exercises.length < 3 && donor.exercises.length > 4) {
      const moved = donor.exercises.splice(donor.exercises.findIndex((e) => e.accessory) >= 0 ? donor.exercises.findIndex((e) => e.accessory) : donor.exercises.length - 1, 1)[0];
      donor.sets -= moved.sets;
      s.exercises.push(moved);
      s.sets += moved.sets;
    }
  }

  return {
    sessions: sessions
      .filter((s) => s.exercises.length > 0)
      .map((s) => {
        // Principals primer; dins de cada grup, l'ordre del pla
        const exercises = [...s.exercises.filter((e) => !e.accessory), ...s.exercises.filter((e) => e.accessory)];
        const muscles = [...new Set(exercises.map((e) => e.muscle ?? muscleOf(e.id)).filter((m): m is Muscle => !!m))];
        return { exercises, muscles };
      }),
    deficit: deficitObj,
    doneSessions: done.length,
    leftOut,
    leftOutAccessories,
  };
}
