// Plans recomanats segons els dies que vas al gimnàs, pensats com ho faria un entrenador:
// cada múscul es treballa 2 vegades per setmana, amb uns 10–14 sèries setmanals en els grans
// grups i 6–8 en els xicotets (que ja treballen en els exercicis bàsics).
// Es reutilitzen els exercicis que ja coneixes (el mateix id), així l'historial i la progressió continuen.
import { DEFAULT_DAYS, getExercise, MUSCLES, muscleOf, type CustomDays, type DayKey, type Exercise, type Muscle } from './plan';
import { LIBRARY } from './library';

type Item = [id: string, sets: number, repMin: number, repMax: number, restSec: number, accessory?: boolean];
type DayTpl = { key: DayKey; name: string; focus: string; items: Item[] };

export type SplitId = 3 | 4 | 5;

const TORS_FORCA: Item[] = [
  ['press-banca', 4, 6, 8, 150],
  ['rem-maquina', 3, 6, 8, 120],
  ['press-militar', 3, 8, 10, 120],
  ['jalo-pit', 3, 8, 10, 90],
  ['elevacions-laterals', 2, 12, 15, 60, true],
  ['curl-biceps', 2, 8, 12, 60, true],
  ['extensio-triceps', 2, 10, 12, 60, true],
];
const CAMES_FORCA: Item[] = [
  ['esquat', 3, 6, 8, 150],
  ['romanes-barra', 3, 6, 8, 150],
  ['gambades', 2, 8, 10, 90],
  ['curl-femoral', 3, 10, 12, 90],
  ['bessons', 3, 10, 15, 60, true],
  ['planxa', 3, 30, 45, 60, true],
];
const TORS_VOLUM: Item[] = [
  ['press-inclinat', 3, 8, 10, 120],
  ['rem-politja', 3, 10, 12, 90],
  ['lib-jalo-estret', 3, 10, 12, 90],
  ['lib-creuats-politja', 3, 12, 15, 60, true],
  ['lib-laterals-politja', 3, 12, 15, 60, true],
  ['lib-curl-martell', 2, 10, 12, 60, true],
  ['lib-triceps-corda', 2, 12, 15, 60, true],
];
const CAMES_VOLUM: Item[] = [
  ['premsa', 3, 10, 12, 120],
  ['lib-hip-thrust', 3, 8, 12, 90],
  ['romanes-manuelles', 3, 10, 12, 90],
  ['lib-extensio-quadriceps', 2, 12, 15, 60, true],
  ['lib-bessons-assegut', 3, 12, 15, 60, true],
  ['abdomen', 3, 10, 15, 60, true],
];

export const SPLITS: Record<SplitId, { title: string; why: string; weekdays: string; days: DayTpl[] }> = {
  3: {
    title: 'Cos sencer (3 dies)',
    why: 'Amb 3 dies, el millor és treballar tot el cos cada dia: cada múscul rep estímul 3 vegades per setmana.',
    weekdays: 'dilluns, dimecres i divendres',
    days: [],
  },
  4: {
    title: 'Tors i cames (4 dies)',
    why: 'Amb 4 dies, separar tors i cames permet més volum per múscul i descansar millor: cada múscul es treballa 2 vegades per setmana, un dia més pesat (força) i un altre amb més repeticions (volum).',
    weekdays: 'dilluns, dimarts, dijous i divendres',
    days: [
      { key: 'A', name: 'Tors (força)', focus: 'Pit, esquena i espatles pesat', items: TORS_FORCA },
      { key: 'B', name: 'Cames (força)', focus: 'Esquat i pes mort romanés pesat', items: CAMES_FORCA },
      { key: 'C', name: 'Tors (volum)', focus: 'Més repeticions i braços', items: TORS_VOLUM },
      { key: 'D', name: 'Cames (volum)', focus: 'Premsa, glutis i isquiotibials', items: CAMES_VOLUM },
    ],
  },
  5: {
    title: 'Tors, cames, empènyer, estirar i cames (5 dies)',
    why: 'Amb 5 dies, els dos primers són de força (tors i cames) i els altres tres reparteixen el volum: empènyer (pit, espatles, tríceps), estirar (esquena, bíceps) i cames. Cada múscul, 2 vegades per setmana.',
    weekdays: 'dilluns, dimarts, dimecres, divendres i dissabte',
    days: [
      { key: 'A', name: 'Tors (força)', focus: 'Pit, esquena i espatles pesat', items: TORS_FORCA },
      { key: 'B', name: 'Cames (força)', focus: 'Esquat i pes mort romanés pesat', items: CAMES_FORCA },
      {
        key: 'C',
        name: 'Empènyer',
        focus: 'Pit, espatles i tríceps',
        items: [
          ['press-inclinat', 3, 8, 10, 120],
          ['lib-press-pit-maquina', 3, 10, 12, 90],
          ['lib-press-espatles-maquina', 2, 10, 12, 90],
          ['lib-laterals-politja', 3, 12, 15, 60, true],
          ['lib-creuats-politja', 3, 12, 15, 60, true],
          ['lib-triceps-corda', 3, 12, 15, 60, true],
        ],
      },
      {
        key: 'D',
        name: 'Estirar',
        focus: 'Esquena, part de darrere de l’espatla i bíceps',
        items: [
          ['lib-dominades-assistides', 3, 6, 10, 120],
          ['rem-politja', 3, 10, 12, 90],
          ['lib-rem-manuella', 3, 8, 12, 90],
          ['lib-face-pull', 3, 12, 15, 60, true],
          ['lib-curl-martell', 2, 10, 12, 60, true],
          ['lib-curl-politja', 2, 12, 15, 60, true],
        ],
      },
      { key: 'E', name: 'Cames (volum)', focus: 'Premsa, glutis i isquiotibials', items: CAMES_VOLUM },
    ],
  },
};

function build(item: Item): Exercise | null {
  const [id, sets, repMin, repMax, restSec, accessory] = item;
  const src = getExercise(id) ?? LIBRARY.find((e) => e.id === id);
  if (!src) return null;
  const ex: Exercise = { ...src, sets, repMin, repMax, restSec, accessory: accessory || undefined, superset: undefined, base: undefined, from: undefined };
  // L'exercici per temps (planxa) manté els seus segons
  if (src.kind === 'time') return { ...ex, repMin: src.repMin, repMax: src.repMax };
  return ex;
}

/** Dies del pla recomanat (per a 3 dies, el pla original). */
export function splitDays(id: SplitId): { key: DayKey; name: string; focus: string; exercises: Exercise[] }[] {
  if (id === 3) return DEFAULT_DAYS.map((d) => ({ key: d.key, name: d.name, focus: 'Cos sencer', exercises: d.exercises }));
  return SPLITS[id].days.map((d) => ({
    key: d.key,
    name: d.name,
    focus: d.focus,
    exercises: d.items.map(build).filter((e): e is Exercise => !!e),
  }));
}

/** Sèries de treball per setmana i grup muscular (fent cada dia del pla una vegada). */
export function weeklySets(days: { exercises: Exercise[] }[]): { muscle: Muscle; sets: number }[] {
  const n = new Map<Muscle, number>();
  for (const d of days) for (const e of d.exercises) {
    const m = e.muscle ?? muscleOf(e.id);
    if (m) n.set(m, (n.get(m) ?? 0) + e.sets);
  }
  return MUSCLES.map((muscle) => ({ muscle, sets: n.get(muscle) ?? 0 }));
}

export function splitCustomDays(id: SplitId): CustomDays | null {
  if (id === 3) return null;
  return Object.fromEntries(splitDays(id).map((d) => [d.key, d.exercises]));
}

/** Pla recomanat segons quants dies vas al gimnàs. */
export function recommendedSplit(weekdays: number): SplitId {
  return weekdays >= 5 ? 5 : weekdays === 4 ? 4 : 3;
}
