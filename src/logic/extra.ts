// Sessió extra: un dia que no tocava però vols entrenar. Es proposa una sessió curta que treballa
// el que menys has fet esta setmana i deixa descansar el que vas fer ahir o hui (com ho faria un entrenador).
import { MUSCLES, type Exercise, type Muscle } from '@/data/plan';
import { canDo, type Place } from '@/data/equipment';
import type { Workout } from '@/data/types';
import { workSets } from './progression';

export type ExtraSession = {
  label: string;
  muscles: Muscle[];
  exercises: Exercise[];
  /** Músculs que es deixen descansar (treballats en les últimes 48 h i que no entren hui) */
  tired: Muscle[];
};

export const SHORT: Record<Muscle, string> = {
  Pit: 'pit',
  Esquena: 'esquena',
  Espatles: 'espatles',
  Quàdriceps: 'quàdriceps',
  'Isquiotibials i glutis': 'glutis i isquios',
  Bíceps: 'bíceps',
  Tríceps: 'tríceps',
  Bessons: 'bessons',
  Abdomen: 'abdomen',
};

/** Músculs xicotets: es recuperen ràpid i no resten per a la pròxima sessió del pla */
const SMALL = new Set<Muscle>(['Espatles', 'Bíceps', 'Tríceps', 'Bessons', 'Abdomen']);
/** Exercicis que no aporten prou en una sessió curta (p. ex. el deltoide frontal ja treballa en tots els presses) */
const LOW_VALUE = new Set(['lib-elevacions-frontals']);
/** Ordre dins de la sessió: primer els grans, després la resta */
const ORDER: Muscle[] = ['Quàdriceps', 'Isquiotibials i glutis', 'Pit', 'Esquena', 'Espatles', 'Bíceps', 'Tríceps', 'Bessons', 'Abdomen'];
/** Per a un dia extra, millor material que cansa menys (màquina, manuelles) que la barra */
const LOAD_RANK: Record<Exercise['load'], number> = { maquina: 0, manuelles: 1, corporal: 2, barra: 3 };

export function joinCa(list: string[]): string {
  return list.length <= 1 ? (list[0] ?? '') : `${list.slice(0, -1).join(', ')} i ${list[list.length - 1]}`;
}

export function extraSession(o: {
  workouts: Workout[];
  /** Dies del pla actiu (per als objectius setmanals i per a variar) */
  days: { exercises: Exercise[] }[];
  /** Exercicis que es poden triar */
  all: Exercise[];
  place: Place | null;
  muscleOf: (id: string) => Muscle | undefined;
  now?: Date;
  size?: number;
}): ExtraSession {
  const now = (o.now ?? new Date()).getTime();
  const size = o.size ?? 5;
  const ago = (w: Workout) => (now - new Date(w.finishedAt).getTime()) / 3_600_000;

  const target = new Map<Muscle, number>();
  const inPlan = new Set<string>();
  for (const d of o.days)
    for (const e of d.exercises) {
      inPlan.add(e.id);
      if (e.from) inPlan.add(e.from);
      const m = e.muscle ?? o.muscleOf(e.id);
      if (m) target.set(m, (target.get(m) ?? 0) + e.sets);
    }

  const tired = new Set<Muscle>();
  const week = new Map<Muscle, number>();
  const recentIds = new Set<string>();
  for (const w of o.workouts) {
    const h = ago(w);
    if (h < 0 || h > 7 * 24) continue;
    for (const e of w.exercises) {
      const n = workSets(e.sets).length;
      if (!n) continue;
      recentIds.add(e.exerciseId);
      const m = o.muscleOf(e.exerciseId);
      if (!m) continue;
      week.set(m, (week.get(m) ?? 0) + n);
      if (h <= 48) tired.add(m);
    }
  }

  // Del que menys has fet (en proporció al pla) al que més
  const ratio = (m: Muscle) => (week.get(m) ?? 0) / Math.max(1, target.get(m) ?? 6);
  const byRatio = (list: readonly Muscle[]) => [...list].sort((x, y) => ratio(x) - ratio(y));
  // Com a molt 2 músculs grans, i només si van curts esta setmana: és un dia de més i no ha de restar a la sessió següent
  const chosen: Muscle[] = byRatio(MUSCLES.filter((m) => !SMALL.has(m) && !tired.has(m) && ratio(m) < 0.67)).slice(0, 2);
  for (const m of byRatio(MUSCLES.filter((m) => SMALL.has(m) && !tired.has(m)))) if (chosen.length < size) chosen.push(m);
  // Després d'un full body quasi tot està cansat: s'omple amb músculs xicotets (es recuperen ràpid), amb menys sèries
  const light = new Set<Muscle>();
  for (const m of byRatio(MUSCLES.filter((m) => SMALL.has(m) && tired.has(m)))) {
    if (chosen.length >= Math.min(4, size)) break;
    chosen.push(m);
    light.add(m);
  }
  chosen.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));

  const used = new Set<string>();
  const exercises: Exercise[] = [];
  const muscles: Muscle[] = [];
  for (const m of chosen) {
    const cands = o.all
      .filter((e) => !used.has(e.id) && !LOW_VALUE.has(e.id) && (e.muscle ?? o.muscleOf(e.id)) === m && canDo(e.id, o.place))
      .sort(
        (a, b) =>
          // Primer el que no està en el pla ni has fet esta setmana (variar), després el que cansa menys
          Number(inPlan.has(a.id)) - Number(inPlan.has(b.id)) ||
          Number(recentIds.has(a.id)) - Number(recentIds.has(b.id)) ||
          // Músculs xicotets: aïllament; grans: un bàsic amb màquina o manuelles
          (SMALL.has(m) ? Number(!a.accessory) - Number(!b.accessory) : Number(!!a.accessory) - Number(!!b.accessory)) ||
          LOAD_RANK[a.load] - LOAD_RANK[b.load],
      );
    const pick = cands[0];
    if (!pick) continue;
    used.add(pick.id);
    muscles.push(m);
    exercises.push({ ...pick, sets: Math.min(light.has(m) ? 2 : 3, pick.sets || 3), superset: false, from: undefined, base: undefined });
  }
  // Bíceps i tríceps seguits en superserie (estalvia temps)
  const bi = exercises.findIndex((e) => (e.muscle ?? o.muscleOf(e.id)) === 'Bíceps');
  const tri = exercises.findIndex((e) => (e.muscle ?? o.muscleOf(e.id)) === 'Tríceps');
  if (bi >= 0 && tri === bi + 1) exercises[bi] = { ...exercises[bi], superset: true };

  return {
    label: `Extra: ${joinCa(muscles.map((m) => SHORT[m]))}`,
    muscles,
    exercises,
    tired: MUSCLES.filter((m) => tired.has(m) && !muscles.includes(m)),
  };
}

/**
 * Sessió exprés (20–25 min) per als dies amb poc temps: cos sencer en circuit, 2 sèries per exercici,
 * en parelles (superseries) i descansos curts. Amb el material del lloc on estàs. No compta en la rotació.
 */
export function expressSession(o: {
  all: Exercise[];
  place: Place | null;
  muscleOf: (id: string) => Muscle | undefined;
  workouts?: Workout[];
}): ExtraSession {
  // Parelles que no es molesten: cames + empenta, esquena + maluc, i abdomen al final
  // Manuelles primer (canvis ràpids i fàcils de dosificar); dominades o fons, millor no en un circuit ràpid
  const X_LOAD: Record<Exercise['load'], number> = { manuelles: 0, corporal: 1, barra: 2, maquina: 3 };
  const ORDER_X: Muscle[] = ['Quàdriceps', 'Pit', 'Esquena', 'Isquiotibials i glutis', 'Espatles', 'Abdomen'];
  const recent = new Set((o.workouts ?? []).slice(-6).flatMap((w) => w.exercises.map((e) => e.exerciseId)));
  const used = new Set<string>();
  const exercises: Exercise[] = [];
  const muscles: Muscle[] = [];
  // Pit: flexions (sense material, canvi ràpid i es poden fer en qualsevol lloc)
  const PREF_X: Partial<Record<Muscle, string>> = { Pit: 'lib-flexions' };
  for (const m of ORDER_X) {
    const small = SMALL.has(m);
    const pref = PREF_X[m] ? o.all.find((e) => e.id === PREF_X[m] && canDo(e.id, o.place)) : undefined;
    const pick = pref ?? o.all
      .filter((e) => !used.has(e.id) && !LOW_VALUE.has(e.id) && (e.muscle ?? o.muscleOf(e.id)) === m && canDo(e.id, o.place) && e.load !== 'maquina')
      .sort(
        (a, b) =>
          // Grans: un bàsic; xicotets: aïllament. Millor manuelles o pes corporal (canvis ràpids) i el que no has fet fa poc
          (small ? Number(!a.accessory) - Number(!b.accessory) : Number(!!a.accessory) - Number(!!b.accessory)) ||
          X_LOAD[a.load] - X_LOAD[b.load] ||
          Number(recent.has(a.id)) - Number(recent.has(b.id)),
      )[0];
    if (!pick) continue;
    used.add(pick.id);
    muscles.push(m);
    exercises.push({ ...pick, sets: 2, restSec: 45, superset: false, from: undefined, base: undefined });
  }
  // Superseries de dos en dos (l'últim sol si queda imparell)
  for (let i = 0; i + 1 < exercises.length; i += 2) exercises[i] = { ...exercises[i], superset: true };
  return { label: 'Exprés: cos sencer', muscles, exercises, tired: [] };
}
