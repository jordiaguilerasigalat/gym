// Temps d'entrenament: estimació de la durada, ajust al temps disponible i descansos.
import type { Exercise } from '@/data/plan';
import type { ActiveWorkout, RestScale, SetKind, Workout } from '@/data/types';

const SCALE: Record<RestScale, number> = { curt: 0.75, normal: 1, llarg: 1.25, propi: 1 };

/** Descans triat en Ajustos («A la meua manera»), en segons. */
export const DEFAULT_CUSTOM_REST = { main: 120, acc: 60 };
let custom = DEFAULT_CUSTOM_REST;
export function setCustomRest(main: number | undefined, acc: number | undefined) {
  custom = { main: main ?? DEFAULT_CUSTOM_REST.main, acc: acc ?? DEFAULT_CUSTOM_REST.acc };
}
/** Canvi d'exercici: preparar la màquina, els discos... */
const CHANGE_SEC = 60;

const round15 = (s: number) => Math.max(30, Math.round(s / 15) * 15);

/** Descans després d'una sèrie, segons l'exercici, el tipus de sèrie i l'ajust de l'usuari. */
export function restFor(ex: Exercise, kind: SetKind | undefined, scale: RestScale = 'normal'): number {
  if (kind === 'warmup') return Math.min(60, ex.restSec);
  const base = scale === 'propi' ? (ex.accessory ? custom.acc : custom.main) : ex.restSec * SCALE[scale];
  return round15(kind === 'failure' ? base + 30 : base);
}

/**
 * Descans intel·ligent: si la sèrie ha costat molt (RIR 0–1) es descansa més;
 * si ha sigut fàcil (RIR 3 o més) en un accessori, una mica menys. Torna els segons a sumar (o restar).
 */
export function restAdjustForRir(ex: Exercise, rir: number): number {
  if (rir <= 1) return ex.accessory ? 15 : 30;
  if (rir >= 3 && ex.accessory) return -15;
  return 0;
}

/** Segons que dura una sèrie de treball. */
export function setWorkSec(ex: Exercise): number {
  if (ex.kind === 'time') return Math.round(((ex.repMin + ex.repMax) / 2) * (ex.perSide ? 2 : 1));
  return Math.round(((ex.repMin + ex.repMax) / 2) * 4 * (ex.perSide ? 2 : 1));
}

export type PlanItem = { ex: Exercise; sets: number; warmups: number };

/** Durada estimada (segons) d'una llista d'exercicis amb les seues sèries. */
export function estimateSec(items: PlanItem[], scale: RestScale = 'normal'): number {
  let t = 0;
  for (const { ex, sets, warmups } of items) {
    if (sets + warmups <= 0) continue;
    t += CHANGE_SEC;
    t += warmups * (30 + restFor(ex, 'warmup'));
    // Després de l'última sèrie també es canvia d'exercici; el descans de la darrera no compta
    t += sets * setWorkSec(ex) + Math.max(0, sets - 1) * restFor(ex, undefined, scale);
  }
  return t;
}

export type Fit = { items: PlanItem[]; changes: string[]; fits: boolean };

/**
 * Retalla el pla per a cabre en el temps que tens:
 * 1) els accessoris perden sèries (mínim 1), del final cap amunt;
 * 2) es lleven accessoris sencers, començant per l'últim;
 * 3) els exercicis principals baixen a 2 sèries, començant per l'últim.
 * Els primers exercicis (els més importants) són els últims a tocar-se.
 */
export function fitToTime(items: PlanItem[], minutes: number, scale: RestScale = 'normal'): Fit {
  const budget = minutes * 60;
  const out = items.map((i) => ({ ...i }));
  const fits = () => estimateSec(out, scale) <= budget;
  const order = [...out.keys()].reverse();

  for (const i of order) {
    while (!fits() && out[i].ex.accessory && out[i].sets > 1) out[i].sets--;
  }
  for (const i of order) {
    if (fits()) break;
    if (out[i].ex.accessory) {
      out[i].sets = 0;
      out[i].warmups = 0;
    }
  }
  for (const i of order) {
    while (!fits() && !out[i].ex.accessory && out[i].sets > 2) out[i].sets--;
  }

  const changes: string[] = [];
  out.forEach((o, i) => {
    const before = items[i].sets;
    if (o.sets === 0 && before > 0) changes.push(`${o.ex.name}: fora`);
    else if (o.sets < before) changes.push(`${o.ex.name}: ${before} → ${o.sets} ${o.sets === 1 ? "sèrie" : "sèries"}`);
  });
  return { items: out, changes, fits: fits() };
}

/**
 * El teu ritme real comparat amb l'estimació (1 = igual; 1,2 = un 20 % més lent).
 * Es calcula amb les últimes sessions que tenen temps actiu guardat.
 */
export function paceFactor(workouts: Workout[], estimateOf: (w: Workout) => number): number {
  const recent = [...workouts]
    .filter((w) => (w.activeSec ?? 0) > 600)
    .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
    .slice(0, 5);
  const ratios = recent
    .map((w) => {
      const est = estimateOf(w);
      return est > 0 ? (w.activeSec as number) / est : 0;
    })
    .filter((r) => r > 0);
  if (!ratios.length) return 1;
  const avg = ratios.reduce((a, b) => a + b, 0) / ratios.length;
  return Math.min(1.6, Math.max(0.7, avg));
}

/** Segons que falten per acabar la sessió en marxa (sense el factor de ritme). */
export function remainingSec(active: ActiveWorkout, getEx: (id: string) => Exercise | undefined, scale: RestScale = 'normal'): number {
  let t = 0;
  for (const d of active.exercises) {
    const ex = getEx(d.exerciseId);
    if (!ex || d.skipped) continue;
    const left = d.sets.filter((s) => !s.done);
    if (!left.length) continue;
    const started = d.sets.some((s) => s.done);
    if (!started) t += CHANGE_SEC;
    for (const s of left) {
      t += s.kind === 'warmup' ? 30 + restFor(ex, 'warmup') : setWorkSec(ex) + restFor(ex, s.kind, scale);
    }
    // L'últim descans de l'exercici no es fa
    t -= restFor(ex, left.at(-1)?.kind, scale);
  }
  return Math.max(0, t);
}

/** Estimació d'una sessió ja feta, amb les sèries que es van fer de veritat. */
export function workoutEstimateSec(w: Workout, getEx: (id: string) => Exercise | undefined): number {
  return estimateSec(
    w.exercises.flatMap((e) => {
      const ex = getEx(e.exerciseId);
      if (!ex) return [];
      const warmups = e.sets.filter((s) => s.kind === 'warmup').length;
      return [{ ex, sets: e.sets.length - warmups, warmups }];
    }),
  );
}

export const fmtMinutes = (sec: number) => {
  const m = Math.max(1, Math.round(sec / 60));
  return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`;
};
