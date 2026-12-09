import { WEEKS, type Exercise, type TrainingDay } from '@/data/plan';
import type { Workout } from '@/data/types';
import { daysBetween, localDateKey } from './dates';
import { avgRir, bestE1rm, lastLogs, workSets } from './progression';

export type WeekInfo = { week: number; rir: string; goal: string; weight: string; deload?: boolean };

export type BlockKind = 'inici' | 'volum' | 'forca';

/** Bloc 1: aprendre i fixar càrregues. Després s'alternen volum (parells) i força (senars). */
export function blockKind(block: number): BlockKind {
  if (block <= 1) return 'inici';
  return block % 2 === 0 ? 'volum' : 'forca';
}

export const BLOCK_META: Record<BlockKind, { title: string; summary: string; changes: string[] }> = {
  inici: {
    title: 'Mes 1 · Recomposició corporal',
    summary: 'Aprendre la tècnica i fixar els pesos de partida amb doble progressió.',
    changes: [],
  },
  volum: {
    title: 'Bloc de volum',
    summary: 'Més sèries per a fer créixer el múscul, amb l’esforç una mica més alt.',
    changes: [
      '+1 sèrie als exercicis principals (màxim 4).',
      'Accessoris amb 2 repeticions més de rang (més bombeig, menys pes).',
      '4 setmanes pujant i la 5a de descàrrega.',
    ],
  },
  forca: {
    title: 'Bloc de força',
    summary: 'Menys repeticions i més pes en els exercicis principals.',
    changes: [
      'Exercicis principals amb 2 repeticions menys de rang i 30 s més de descans.',
      'Sèries i accessoris com al pla base.',
      '4 setmanes pujant i la 5a de descàrrega.',
    ],
  },
};

const BLOCK_WEEKS: Record<Exclude<BlockKind, 'inici'>, WeekInfo[]> = {
  volum: [
    { week: 1, rir: '2–3', goal: 'Adaptar-se a les sèries noves', weight: 'Mateix pes que al final del bloc anterior' },
    { week: 2, rir: '2', goal: 'Pujar repeticions', weight: '+1 rep on pugues' },
    { week: 3, rir: '1–2', goal: 'Sostre del rang', weight: 'Puja pes on arribes al sostre' },
    { week: 4, rir: '1', goal: 'Apurar', weight: 'Última setmana forta del bloc' },
    { week: 5, rir: '3–4', goal: 'Setmana de descàrrega', weight: 'Mateix pes, només 2 sèries per exercici', deload: true },
  ],
  forca: [
    { week: 1, rir: '2–3', goal: 'Tantejar el rang nou', weight: 'Puja un 5–10 % el pes dels principals' },
    { week: 2, rir: '2', goal: 'Consolidar', weight: 'Mateix pes i +1 rep' },
    { week: 3, rir: '1–2', goal: 'Pujar càrregues', weight: 'Puja on arribes al sostre' },
    { week: 4, rir: '1', goal: 'Apurar', weight: 'Intenta un rècord en cada principal' },
    { week: 5, rir: '3–4', goal: 'Setmana de descàrrega', weight: 'Mateix pes, només 2 sèries per exercici', deload: true },
  ],
};

/** Setmanes que dura el bloc (inclosa la de descàrrega). */
export function blockLength(block: number): number {
  return blockKind(block) === 'inici' ? 7 : 5;
}

/** Setmanes del bloc per a mostrar al pla. */
export function blockWeeks(block: number): WeekInfo[] {
  const k = blockKind(block);
  if (k === 'inici') {
    return [
      ...WEEKS,
      { week: 5, rir: '1–2', goal: 'Continuar pujant càrregues', weight: 'Doble progressió (setmanes 5 i 6)' },
      { week: 7, rir: '3–4', goal: 'Setmana de descàrrega', weight: 'Mateix pes, només 2 sèries per exercici', deload: true },
    ];
  }
  return BLOCK_WEEKS[k];
}

export function weekInfo(week: number, block = 1): WeekInfo {
  const k = blockKind(block);
  if (k === 'inici') {
    if (week <= 4) return WEEKS[Math.max(0, week - 1)];
    if (week === 7) return { week, rir: '3–4', goal: 'Setmana de descàrrega', weight: 'Mateix pes, només 2 sèries per exercici', deload: true };
    if (week > 7) return { week, rir: '1–2', goal: 'Bloc acabat', weight: 'Comença el bloc següent quan vulgues' };
    return { week, rir: '1–2', goal: 'Continuar pujant càrregues', weight: 'Doble progressió en cada exercici' };
  }
  const list = BLOCK_WEEKS[k];
  if (week <= list.length) return list[Math.max(0, week - 1)];
  return { week, rir: '1–2', goal: 'Bloc acabat', weight: 'Comença el bloc següent quan vulgues' };
}

export function isDeloadWeek(week: number, block: number): boolean {
  return !!weekInfo(week, block).deload;
}

export function blockFinished(week: number, block: number): boolean {
  return week > blockLength(block);
}

type Base = NonNullable<Exercise['base']>;

/** Valors del pla base de l'exercici (abans de cap bloc). */
function baseOf(ex: Exercise): Base {
  return ex.base ?? { sets: ex.sets, repMin: ex.repMin, repMax: ex.repMax, restSec: ex.restSec };
}

/** Ajusta un exercici per al tipus de bloc, sempre a partir dels valors base. */
export function adjustForBlock(ex: Exercise, kind: BlockKind): Exercise {
  const base = baseOf(ex);
  const out: Exercise = { ...ex, base, sets: base.sets, repMin: base.repMin, repMax: base.repMax, restSec: base.restSec };
  if (ex.kind === 'time' || kind === 'inici') return out;
  if (kind === 'volum') {
    if (ex.accessory) {
      out.repMin = base.repMin + 2;
      out.repMax = base.repMax + 2;
    } else {
      out.sets = Math.min(4, base.sets + 1);
    }
  } else if (!ex.accessory) {
    out.repMin = Math.max(3, base.repMin - 2);
    out.repMax = Math.max(out.repMin + 1, base.repMax - 2);
    out.restSec = base.restSec + 30;
  }
  return out;
}

export function nextBlockDays(days: TrainingDay[], nextBlock: number): Record<string, Exercise[]> {
  const kind = blockKind(nextBlock);
  return Object.fromEntries(days.map((d) => [d.key, d.exercises.map((e) => adjustForBlock(e, kind))]));
}

// ---------- Descàrrega intel·ligent ----------

export type DeloadAdvice = { suggest: boolean; stalled: string[]; painCount: number };

/**
 * Proposa una descàrrega quan la força s'estanca i l'esforç ja és molt alt:
 * en almenys 2 exercicis principals (o un 40 %) no ha millorat el 1RM estimat en les 3 últimes sessions
 * i l'última es va fer amb RIR ≤ 1; o quan hi ha 3 molèsties o més en 14 dies.
 */
export function deloadAdvice(workouts: Workout[], days: TrainingDay[], today = new Date(), names?: (id: string) => string): DeloadAdvice {
  const main = days.flatMap((d) => d.exercises).filter((e) => !e.accessory && e.kind === 'reps');
  const stalled: string[] = [];
  let checked = 0;
  for (const ex of main) {
    const h = lastLogs(workouts, ex.id, 3);
    if (h.length < 3) continue;
    checked++;
    const [latest, , oldest] = h;
    const now = bestE1rm(workSets(latest.log.sets));
    const before = bestE1rm(workSets(oldest.log.sets));
    const rir = avgRir(latest.log.sets);
    const belowMin = workSets(latest.log.sets).some((s) => s.reps < ex.repMin);
    if (now <= before + 0.5 && ((rir != null && rir <= 1) || belowMin)) stalled.push(names ? names(ex.id) : ex.name);
  }
  const todayKey = localDateKey(today);
  const ago = (w: Workout) => daysBetween(localDateKey(new Date(w.finishedAt)), todayKey);
  // Si fa poc que vas fer descàrrega, no cal tornar-la a proposar
  if (workouts.some((w) => w.deload && ago(w) <= 10)) return { suggest: false, stalled: [], painCount: 0 };
  const painCount = workouts
    .filter((w) => ago(w) <= 14)
    .reduce((n, w) => n + w.exercises.filter((e) => e.pain).length, 0);
  const suggest = (checked > 0 && stalled.length >= Math.max(2, Math.ceil(checked * 0.4))) || painCount >= 3;
  return { suggest, stalled, painCount };
}

/**
 * Esforç objectiu d'un exercici concret: els principals segueixen el de la setmana (mai per davall de RIR 1),
 * i els accessoris s'apuren una repetició més (són segurs prop de la fallada). En descàrrega, el de la setmana.
 */
export function rirFor(ex: { accessory?: boolean } | null | undefined, info: Pick<WeekInfo, 'rir' | 'deload'>): string {
  if (!ex || info.deload) return info.rir;
  const nums = info.rir.split(/[–-]/).map((n) => parseInt(n, 10)).filter((n) => !Number.isNaN(n));
  if (!nums.length) return info.rir;
  let lo = Math.min(...nums);
  let hi = Math.max(...nums);
  if (ex.accessory) {
    lo = Math.max(0, lo - 1);
    hi = Math.max(1, hi - 1);
  } else if (hi <= 1) {
    hi = 2; // amb dèficit, els principals mai a RIR 1 just
  }
  return lo === hi ? String(lo) : `${lo}–${hi}`;
}
