import type { Exercise } from '@/data/plan';
import type { PlateSettings, SetLog } from '@/data/types';

export type PlateResult = {
  /** Discos per a cada costat, del més gran al més xicotet */
  perSide: number[];
  /** Pes que no es pot fer amb els discos disponibles (kg en total) */
  missing: number;
};

/** Quins discos posar a cada costat de la barra per a arribar a un pes total. */
export function platesFor(total: number, cfg: PlateSettings): PlateResult | null {
  if (!(total > cfg.bar)) return null;
  let side = Math.round(((total - cfg.bar) / 2) * 1000) / 1000;
  const perSide: number[] = [];
  for (const p of [...cfg.plates].sort((a, b) => b - a)) {
    while (side + 1e-9 >= p) {
      perSide.push(p);
      side = Math.round((side - p) * 1000) / 1000;
    }
  }
  return { perSide, missing: Math.round(side * 2 * 100) / 100 };
}

/** Pas d'arredoniment del pes segons el material. */
export function weightStep(ex: Exercise): number {
  if (ex.load === 'manuelles') return 1;
  if (ex.increment > 0) return ex.increment;
  return 2.5;
}

const roundTo = (w: number, step: number) => Math.round(w / step) * step;

/**
 * Sèries d'escalfament per a arribar al pes de treball sense cansar-se:
 * 50 % × 8, 70 % × 5 i 85 % × 3 (menys sèries si el pes és baix).
 */
export function warmupRamp(ex: Exercise, work: number, cfg: PlateSettings): SetLog[] {
  if (ex.kind !== 'reps' || ex.load === 'corporal' || ex.accessory || !(work > 0)) return [];
  const step = ex.load === 'barra' ? 2.5 : weightStep(ex);
  const min = ex.load === 'barra' ? cfg.bar : step;
  const scheme: [number, number][] = work >= 40 ? [[0.5, 8], [0.7, 5], [0.85, 3]] : work >= 20 ? [[0.5, 8], [0.75, 4]] : [[0.6, 6]];
  const out: SetLog[] = [];
  for (const [pct, reps] of scheme) {
    const w = Math.max(min, roundTo(work * pct, step));
    if (w >= work) continue;
    if (out.some((s) => s.weight === w)) continue;
    out.push({ weight: w, reps, kind: 'warmup' });
  }
  return out;
}
