// Pla del mes 1 — Recomposició corporal (3 dies/setmana: dilluns, dimecres i divendres)
// Revisat: hip thrust en lloc del 2n romanés, més laterals, pit i part posterior de l'espatla, i superseries als accessoris.
import { LIBRARY } from './library';
import { alternativesFor, canDo, type Place } from './equipment';

export type LoadType = 'barra' | 'manuelles' | 'maquina' | 'corporal';

export type Exercise = {
  id: string;
  name: string;
  /** 'reps' = repeticions, 'time' = segons */
  kind: 'reps' | 'time';
  perSide?: boolean;
  load: LoadType;
  sets: number;
  repMin: number;
  repMax: number;
  restSec: number;
  /** Quant pujar quan s'arriba al sostre del rang (kg; per mà en manuelles) */
  increment: number;
  start: string;
  warmup: string[];
  cue?: string;
  alternative?: string;
  /** Els accessoris són els que es retallen en «mode pressa» */
  accessory?: boolean;
  /** Grup muscular principal (per als exercicis afegits) */
  muscle?: Muscle;
  /** Es fa en superserie amb l'exercici següent del dia */
  superset?: boolean;
  /** Si substitueix un exercici del pla (per no tindre el material en este lloc o per elecció), l'id de l'original */
  from?: string;
  /** Valors del pla base abans dels ajustos de bloc (volum / força) */
  base?: { sets: number; repMin: number; repMax: number; restSec: number };
};

export type DayKey = 'A' | 'B' | 'C' | 'D' | 'E';

/** Dies que es poden afegir al pla (per a anar 4 o 5 dies a la setmana) */
export const EXTRA_DAY_KEYS = ['D', 'E'] as const;

export type TrainingDay = {
  key: DayKey;
  name: string;
  exercises: Exercise[];
};

export const LOAD_LABEL: Record<LoadType, string> = {
  barra: 'pes total (barra de 20 kg + discos)',
  manuelles: 'kg per mà',
  maquina: 'kg de la màquina',
  corporal: 'pes corporal',
};

export const GENERAL_WARMUP = [
  'Bici, cinta o el·líptica suau: 3–4 min a ritme còmode.',
  'Mobilitat: 10 cercles d’espatles per costat, 10 balancejos suaus de cama per costat i 10 esquats sense pes.',
];

export const WEEKS = [
  { week: 1, rir: '3', goal: 'Aprendre la tècnica', weight: 'Tanteja i fixa el pes base' },
  { week: 2, rir: '2–3', goal: 'Pujar repeticions', weight: 'Mateix pes i +1–2 reps' },
  { week: 3, rir: '2', goal: 'Tocar el sostre del rang', weight: 'Puja només on arribes al sostre' },
  { week: 4, rir: '1–2', goal: 'Consolidar càrregues', weight: 'Puja pes i torna al mínim' },
];


/** Pla original. El pla actiu (amb els canvis de l'editor) s'obté amb getDays(). */
/** Braços el dia A (pla de 3 dies): amb només el dia B es quedaven en 2 sèries setmanals. */
/** Obertures al dia B: més pit (la prioritat per a quedar definit amb panxa). */
export const CHEST_B: Exercise = {
  id: 'lib-obertures',
  name: 'Obertures amb manuelles',
  kind: 'reps',
  load: 'manuelles',
  muscle: 'Pit',
  sets: 2, repMin: 12, repMax: 15, restSec: 60, increment: 1,
  start: '4–6 kg per mà',
  warmup: [],
  cue: 'Banc pla o poc inclinat, colzes una mica doblegats i fixos: obri fins a notar l’estirament al pit, sense baixar més avall de l’espatla.',
  accessory: true,
};

export const ARMS_A: Exercise[] = [
  {
    id: 'lib-curl-martell',
    name: 'Curl martell',
    kind: 'reps',
    load: 'manuelles',
    muscle: 'Bíceps',
    sets: 2, repMin: 10, repMax: 15, restSec: 60, increment: 1,
    start: '8–10 kg per mà',
    warmup: [],
    accessory: true,
    superset: true,
  },
  {
    id: 'lib-triceps-cap',
    name: 'Extensió de tríceps sobre el cap',
    kind: 'reps',
    load: 'manuelles',
    muscle: 'Tríceps',
    sets: 2, repMin: 10, repMax: 15, restSec: 60, increment: 1,
    start: 'Una manuella de 8–12 kg amb les dues mans',
    warmup: [],
    accessory: true,
  },
];

export const DEFAULT_DAYS: TrainingDay[] = [
  {
    key: 'A',
    name: 'Dia A',
    exercises: [
      {
        id: 'esquat',
        name: 'Esquat amb barra o multipower',
        kind: 'reps',
        load: 'barra',
        sets: 3, repMin: 6, repMax: 8, restSec: 120, increment: 2.5,
        start: '20 kg (o multipower buit)',
        warmup: ['8 reps sense pes', '6 reps amb la barra sola (20 kg) o multipower buit · descansa 1 min'],
        cue: 'Peus a l’amplada dels muscles, genolls seguint la punta del peu i esquena neutra.',
      },
      {
        id: 'press-banca',
        name: 'Press de banca amb barra o manuelles',
        kind: 'reps',
        load: 'barra',
        sets: 4, repMin: 6, repMax: 8, restSec: 120, increment: 2.5,
        start: '20 kg amb barra o 8–10 kg per mà',
        warmup: ['8 reps amb manuelles de 4–6 kg', '5 reps amb 15–20 kg o manuelles de 6–8 kg · descansa 1 min'],
        cue: 'Peus ferms, muscles arrere i avall, canells rectes i barra al pit mig-baix.',
      },
      {
        id: 'rem-maquina',
        name: 'Rem en màquina amb pit recolzat',
        kind: 'reps',
        load: 'maquina',
        sets: 3, repMin: 8, repMax: 10, restSec: 90, increment: 2.5,
        start: '25–35 kg',
        warmup: ['8 reps amb 15–20 kg · descansa 45–60 s'],
        cue: 'Tronc ferm sense estirades, colzes arrere i muscles lluny de les orelles.',
      },
      {
        id: 'lib-hip-thrust',
        name: 'Hip thrust amb barra o en màquina',
        kind: 'reps',
        load: 'barra',
        muscle: 'Isquiotibials i glutis',
        sets: 3, repMin: 8, repMax: 12, restSec: 90, increment: 2.5,
        start: '30–40 kg total (o la màquina amb 20–30 kg)',
        warmup: ['10 reps de pont de glutis a terra', '6 reps amb la barra sola (20 kg) · descansa 1 min'],
        cue: 'Esquena alta recolzada al banc, barbeta avall i empeny amb els talons. Dalt, apreta el gluti 1 s sense arquejar la zona lumbar.',
        alternative: 'Si no hi ha lloc per a la barra: pont de glutis amb una manuella o hip thrust en màquina.',
      },
      {
        id: 'elevacions-laterals',
        name: 'Elevacions laterals amb manuelles',
        kind: 'reps',
        load: 'manuelles',
        sets: 3, repMin: 12, repMax: 15, restSec: 60, increment: 1,
        start: '4–6 kg per mà',
        warmup: [],
        accessory: true,
        superset: true,
      },
      {
        id: 'planxa',
        name: 'Planxa abdominal',
        kind: 'time',
        load: 'corporal',
        sets: 3, repMin: 30, repMax: 45, restSec: 60, increment: 0,
        start: 'Pes corporal',
        warmup: [],
        accessory: true,
      },
      ...ARMS_A,
    ],
  },
  {
    key: 'B',
    name: 'Dia B',
    exercises: [
      // Pit primer: és la prioritat (amb panxa, el pit ha de créixer prou perquè es note)
      {
        id: 'press-inclinat',
        name: 'Press inclinat amb manuelles',
        kind: 'reps',
        load: 'manuelles',
        sets: 4, repMin: 8, repMax: 10, restSec: 120, increment: 1,
        start: '8–10 kg per mà',
        warmup: ['8 reps amb 4–6 kg', '5 reps amb 6–8 kg · descansa 1 min'],
      },
      {
        id: 'romanes-barra',
        name: 'Pes mort romanés amb barra o manuelles',
        kind: 'reps',
        load: 'barra',
        sets: 3, repMin: 6, repMax: 8, restSec: 120, increment: 2.5,
        start: '20–30 kg total (o 10–12 kg per mà)',
        warmup: ['8 reps sense pes (maluc arrere)', '6 reps amb 15 kg o manuelles de 6 kg · descansa 1 min'],
        cue: 'Genolls quasi rectes, maluc arrere fregant les cuixes i esquena neutra.',
      },
      {
        id: 'jalo-pit',
        name: 'Jaló al pit en politja',
        kind: 'reps',
        load: 'maquina',
        sets: 3, repMin: 8, repMax: 10, restSec: 90, increment: 2.5,
        start: '30–40 kg',
        warmup: ['8 reps amb 15–20 kg · descansa 45–60 s'],
        cue: 'Pit alt i barra a la part alta del pit sense balancejar-te.',
      },
      {
        id: 'premsa',
        name: 'Premsa de cames',
        kind: 'reps',
        load: 'maquina',
        sets: 3, repMin: 10, repMax: 12, restSec: 90, increment: 5,
        start: '40–60 kg',
        warmup: ['8 reps amb 20–30 kg · descansa 45–60 s'],
      },
      {
        id: 'curl-biceps',
        name: 'Curl de bíceps amb manuelles',
        kind: 'reps',
        load: 'manuelles',
        sets: 2, repMin: 10, repMax: 12, restSec: 60, increment: 1,
        start: '6–8 kg per mà',
        warmup: [],
        accessory: true,
        superset: true,
      },
      {
        id: 'extensio-triceps',
        name: 'Extensió de tríceps en politja',
        kind: 'reps',
        load: 'maquina',
        sets: 2, repMin: 10, repMax: 12, restSec: 60, increment: 2.5,
        start: '15–20 kg',
        warmup: [],
        accessory: true,
      },
      {
        id: 'lib-face-pull',
        name: 'Face pull en politja',
        kind: 'reps',
        load: 'maquina',
        muscle: 'Espatles',
        sets: 2, repMin: 15, repMax: 20, restSec: 60, increment: 2.5,
        start: '10–15 kg',
        warmup: [],
        cue: 'Corda a l’altura dels ulls: estira cap a la cara obrint els colzes i acaba amb les mans al costat de les orelles.',
        accessory: true,
      },
      CHEST_B,
    ],
  },
  {
    key: 'C',
    name: 'Dia C',
    exercises: [
      {
        id: 'gambades',
        name: 'Gambades estàtiques amb manuelles',
        kind: 'reps',
        perSide: true,
        load: 'manuelles',
        sets: 3, repMin: 8, repMax: 10, restSec: 90, increment: 1,
        start: 'Sense pes o 4–6 kg per mà',
        warmup: ['6 reps per cama sense pes', '4 reps per cama amb el pes de treball (si en portes) · descansa 1 min'],
        cue: 'Pas estable i genoll davanter alineat amb la punta del peu.',
      },
      {
        id: 'press-militar',
        name: 'Press militar amb manuelles assegut',
        kind: 'reps',
        load: 'manuelles',
        sets: 3, repMin: 8, repMax: 10, restSec: 120, increment: 1,
        start: '6–8 kg per mà',
        warmup: ['8 reps amb 4 kg', '5 reps amb 5–6 kg · descansa 1 min'],
      },
      {
        id: 'rem-politja',
        name: 'Rem en politja baixa',
        kind: 'reps',
        load: 'maquina',
        sets: 3, repMin: 10, repMax: 12, restSec: 90, increment: 2.5,
        start: '25–35 kg',
        warmup: ['8 reps amb 15–20 kg · descansa 45–60 s'],
        cue: 'Tronc ferm sense estirades, colzes arrere i muscles lluny de les orelles.',
      },
      {
        id: 'curl-femoral',
        name: 'Curl femoral assegut o estirat',
        kind: 'reps',
        load: 'maquina',
        sets: 3, repMin: 10, repMax: 12, restSec: 90, increment: 2.5,
        start: '20–30 kg',
        warmup: ['8 reps amb 10–15 kg · descansa 45–60 s'],
      },
      {
        id: 'lib-creuats-politja',
        name: 'Creuats en politja',
        kind: 'reps',
        load: 'maquina',
        muscle: 'Pit',
        sets: 3, repMin: 10, repMax: 15, restSec: 60, increment: 2.5,
        start: '5–10 kg per costat',
        warmup: [],
        cue: 'Colzes lleugerament doblegats i fixos: ajunta les mans davant del pit sense que els muscles vagen avant.',
        accessory: true,
        superset: true,
      },
      {
        id: 'lib-laterals-politja',
        name: 'Elevacions laterals en politja',
        kind: 'reps',
        perSide: true,
        load: 'maquina',
        muscle: 'Espatles',
        sets: 2, repMin: 12, repMax: 20, restSec: 60, increment: 2.5,
        start: '2,5–5 kg',
        warmup: [],
        cue: 'Puja el braç fins a l’altura del muscle, amb el colze un poc doblegat, i baixa a poc a poc.',
        accessory: true,
      },
      {
        id: 'bessons',
        name: 'Bessons en premsa',
        kind: 'reps',
        load: 'maquina',
        sets: 3, repMin: 12, repMax: 15, restSec: 60, increment: 5,
        start: '30–50 kg',
        warmup: [],
        accessory: true,
        superset: true,
      },
      {
        id: 'abdomen',
        name: 'Elevació de genolls recolzat o crunch en politja',
        kind: 'reps',
        load: 'corporal',
        sets: 3, repMin: 10, repMax: 15, restSec: 60, increment: 2.5,
        start: 'Pes corporal o 15–20 kg',
        warmup: [],
        accessory: true,
      },
    ],
  },
];

/** Exercicis que estaven en el pla original i ja no hi són (per a l'historial i els altres plans). */
export const RETIRED_DEFAULTS: Exercise[] = [
      {
        id: 'romanes-manuelles',
        name: 'Pes mort romanés amb manuelles',
        kind: 'reps',
        load: 'manuelles',
        sets: 3, repMin: 8, repMax: 10, restSec: 90, increment: 1,
        start: '8–12 kg per mà',
        warmup: ['8 reps amb 4–6 kg per mà · descansa 45–60 s'],
        cue: 'Genolls quasi rectes, maluc arrere fregant les cuixes i esquena neutra.',
      },
];

export type CustomDays = Partial<Record<DayKey, Exercise[]>>;

let activeDays: TrainingDay[] = DEFAULT_DAYS;
let baseDays: TrainingDay[] = DEFAULT_DAYS;
let archive: Exercise[] = [];
let activePlace: Place | null = null;
/** Última vegada que es va fer cada exercici (per a alternar variants en un lloc) */
let lastDone = new Map<string, string>();
/** Mode genoll delicat (Ajustos) */
let kneeCare = false;
export function setKneeCare(on: boolean | undefined) {
  kneeCare = !!on;
}

/** Amb el genoll delicat: exercicis que es canvien per uns altres més amables (per ordre de preferència). */
export const KNEE_SWAPS: Record<string, string[]> = {
  gambades: ['lib-pujades-calaix', 'lib-esquat-goblet', 'premsa'],
};

export function kneeFriendly(list: Exercise[], place: Place | null): Exercise[] {
  if (!kneeCare) return list;
  const all = catalog();
  const used = new Set(list.map((e) => e.id));
  return list.map((ex) => {
    const opts = KNEE_SWAPS[ex.id];
    if (!opts) return ex;
    const pick = opts.map((id) => all.find((e) => e.id === id)).find((e) => e && !used.has(e.id) && canDo(e.id, place));
    if (!pick) return ex;
    used.add(pick.id);
    return { ...replaceKeeping(ex, pick), from: ex.id };
  });
}

/**
 * El magatzem crida açò amb els canvis de l'editor del pla i el lloc on entrenes.
 * El pla base (el de l'editor) no canvia; el que es fa hui porta els canvis del lloc.
 */
export function setActivePlan(
  custom: CustomDays | null | undefined,
  archived: Exercise[] = [],
  place: Place | null = null,
  workouts: { finishedAt: string; exercises: { exerciseId: string; sets: unknown[] }[] }[] = [],
) {
  if (place?.alternate && Object.keys(place.alternate).length) {
    lastDone = new Map();
    for (const w of workouts)
      for (const e of w.exercises)
        if (e.sets.length && (lastDone.get(e.exerciseId) ?? '') < w.finishedAt) lastDone.set(e.exerciseId, w.finishedAt);
  }
  const base = DEFAULT_DAYS.map((d) => (custom?.[d.key] ? { ...d, exercises: custom[d.key]! } : d));
  // Dies extra (D, E): només si s'han afegit, i en ordre
  for (const k of EXTRA_DAY_KEYS) {
    if (!custom?.[k]) break;
    base.push({ key: k, name: `Dia ${k}`, exercises: custom[k]! });
  }
  archive = archived;
  baseDays = base;
  activePlace = place;
  activeDays = withPushupFinisher(
    (place ? base.map((d) => ({ ...d, exercises: adaptToPlace(d.exercises, place) })) : base).map((d) => ({
      ...d,
      exercises: kneeFriendly(d.exercises, place),
    })),
    place,
    workouts,
  );
}

/** Lloc sense màquines de pit ni politja (casa): el pit no pot pujar de pes i se li afigen flexions al final. */
export function isHomeLike(place: Place | null): boolean {
  return !!place && !place.equipment.includes('maq-pit') && !place.equipment.includes('politja');
}

/** Quan la primera sèrie de flexions passa d'estes repeticions, es passa a les declinades (peus en el banc). */
export const PUSHUP_LEVEL_UP = 20;

/**
 * A casa: flexions al final dels dos dies amb més pit (A i B en el pla de 3 dies),
 * 3 sèries quasi al límit. Quan la primera passa de 20, es canvien per les declinades si hi ha banc.
 */
export function withPushupFinisher(
  days: TrainingDay[],
  place: Place | null,
  workouts: { finishedAt: string; exercises: { exerciseId: string; sets: unknown[] }[] }[] = [],
): TrainingDay[] {
  if (!isHomeLike(place) || days.length < 2) return days;
  const chestSets = (d: TrainingDay) => d.exercises.filter((e) => (e.muscle ?? muscleOf(e.id)) === 'Pit').reduce((n, e) => n + e.sets, 0);
  const top = [...days].sort((a, b) => chestSets(b) - chestSets(a) || a.key.localeCompare(b.key)).slice(0, 2).filter((d) => chestSets(d) > 0).map((d) => d.key);
  // Nivell: les declinades si ja les fas o si en l'última sessió de flexions la primera sèrie va passar de 20
  const firstReps = (id: string) => {
    const w = [...workouts].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt)).find((x) => x.exercises.some((e) => e.exerciseId === id && e.sets.length));
    const sets = (w?.exercises.find((e) => e.exerciseId === id)?.sets ?? []) as { reps?: number; kind?: string }[];
    return sets.find((x) => x.kind !== 'warmup')?.reps ?? null;
  };
  const canDecline = canDo('lib-flexions-declinades', place);
  const declined = canDecline && (firstReps('lib-flexions-declinades') != null || (firstReps('lib-flexions') ?? 0) > PUSHUP_LEVEL_UP);
  const base = catalog().find((e) => e.id === (declined ? 'lib-flexions-declinades' : 'lib-flexions'));
  if (!base) return days;
  const finisher: Exercise = {
    ...base,
    sets: 3,
    repMin: declined ? 8 : 10,
    repMax: declined ? 20 : 25,
    restSec: 75,
    accessory: true,
    start: declined
      ? 'Peus damunt del banc: les que pugues ben fetes, deixant-ne 1–2 en reserva'
      : 'Les que pugues ben fetes, deixant-ne 1–2 en reserva. Puja 1–2 per setmana; quan la primera passe de 20, tocaran les declinades',
    cue: 'Cos recte, colzes a uns 45° del cos i baixa fins que el pit quasi toque a terra.',
  };
  return days.map((d) =>
    top.includes(d.key) && !d.exercises.some((e) => e.id === finisher.id) ? { ...d, exercises: [...d.exercises, finisher] } : d,
  );
}

/** Canvia els exercicis que no es poden fer en el lloc (o que has canviat per a este lloc). */
export function adaptToPlace(list: Exercise[], place: Place): Exercise[] {
  const all = catalog();
  const used = new Set(list.map((e) => e.id));
  return list.map((ex) => {
    const chosen = alternatePick(place, ex.id) ?? place.swaps[ex.id];
    if (chosen === ex.id && canDo(ex.id, place)) return ex;
    let alt: Exercise | undefined = chosen ? all.find((e) => e.id === chosen) : undefined;
    if (alt && !canDo(alt.id, place)) alt = undefined;
    if (!alt && !canDo(ex.id, place)) alt = alternativesFor(ex, place, all, muscleOf, [...used])[0];
    if (!alt || alt.id === ex.id) return ex;
    used.add(alt.id);
    return { ...replaceKeeping(ex, alt), from: ex.id };
  }).map((ex) => withCapRange(ex, place));
}

/** Grups on el límit de manuelles es queda curt prompte: més repeticions per a fer-les servir. */
const CAP_RANGE_MUSCLES: Muscle[] = ['Quàdriceps', 'Isquiotibials i glutis', 'Esquena', 'Pit'];

/**
 * En un lloc amb manuelles lleugeres (fins a 20 kg), els exercicis principals amb manuelles de cames,
 * esquena i pit van a 10–15 repeticions: amb poc pes, el múscul creix igual si t'acostes a la fallada.
 */
export function withCapRange(ex: Exercise, place: Place): Exercise {
  if (place.maxDumbbell == null || place.maxDumbbell > 20) return ex;
  if (ex.kind !== 'reps' || ex.accessory || ex.load !== 'manuelles') return ex;
  const m = ex.muscle ?? muscleOf(ex.id);
  if (!m || !CAP_RANGE_MUSCLES.includes(m)) return ex;
  if (ex.repMin >= 10 && ex.repMax >= 15) return ex;
  return { ...ex, repMin: Math.max(10, ex.repMin), repMax: Math.max(15, ex.repMax) };
}

/** Si alternes variants d'un exercici en este lloc: la que fa més temps que no fas (la primera mai feta). */
export function alternatePick(place: Place, id: string, done: Map<string, string> = lastDone): string | undefined {
  const opts = (place.alternate?.[id] ?? []).filter((o) => canDo(o, place));
  if (opts.length < 2) return opts[0];
  return [...opts].sort((a, b) => (done.get(a) ?? '').localeCompare(done.get(b) ?? ''))[0];
}

export function getPlace(): Place | null {
  return activePlace;
}

/** Pla tal com està en l'editor (sense els canvis del lloc). */
export function getBaseDays(): TrainingDay[] {
  return baseDays;
}

export function getDays(): TrainingDay[] {
  return activeDays;
}

export function getDay(key: string): TrainingDay | undefined {
  return activeDays.find((d) => d.key === key);
}

/** Busca un exercici: primer en el pla actiu, després els creats, l'original i la biblioteca. */
export function getExercise(id: string): Exercise | undefined {
  for (const d of activeDays) {
    const e = d.exercises.find((x) => x.id === id);
    if (e) return e;
  }
  for (const d of baseDays) {
    const e = d.exercises.find((x) => x.id === id);
    if (e) return e;
  }
  return (
    archive.find((e) => e.id === id) ??
    DEFAULT_DAYS.flatMap((d) => d.exercises).find((e) => e.id === id) ??
    RETIRED_DEFAULTS.find((e) => e.id === id) ??
    LIBRARY.find((e) => e.id === id)
  );
}

/** Tots els exercicis que es poden triar en l'editor (pla original + biblioteca + creats). */
export function catalog(): Exercise[] {
  const seen = new Set<string>();
  const out: Exercise[] = [];
  for (const e of [...DEFAULT_DAYS.flatMap((d) => d.exercises), ...RETIRED_DEFAULTS, ...LIBRARY, ...archive]) {
    if (seen.has(e.id)) continue;
    seen.add(e.id);
    out.push(e);
  }
  return out;
}

/**
 * Canvia un exercici per un altre en el pla mantenint el seu lloc: sèries, repeticions, descans,
 * superserie i si és accessori (si els dos es mesuren igual, en repeticions o en segons).
 */
export function replaceKeeping(orig: Exercise, alt: Exercise): Exercise {
  if (alt.kind !== orig.kind) return { ...alt, sets: orig.sets, superset: orig.superset, base: undefined };
  return {
    ...alt,
    sets: orig.sets,
    repMin: orig.repMin,
    repMax: orig.repMax,
    restSec: orig.restSec,
    accessory: orig.accessory,
    superset: orig.superset,
    base: orig.base,
  };
}

/** Quantes sèries toquen hui segons els modes actius. */
export function plannedSets(ex: Exercise, opts: { quick: boolean; deload: boolean }): number {
  let n = ex.sets;
  if (opts.deload) n = Math.min(n, 2);
  if (opts.quick && ex.accessory) n = Math.max(1, n - 1);
  return n;
}

export const RULES = [
  'RIR (repeticions en reserva): quantes repeticions et guardes abans de la fallada.',
  'Doble progressió: primer puges repeticions dins del rang; quan arribes al sostre en totes les sèries, puges pes i tornes al mínim.',
  'Quant pujar: barra o màquina +2,5–5 kg; manuelles +1–2 kg per mà.',
  'Si vas amb pressa: retalla 1 sèrie dels accessoris (els del final), no dels exercicis principals.',
  'Esforç: als principals deixa’n 1–3 en recambra segons la setmana (amb dèficit de calories no cal arribar al límit); als accessoris apura més (RIR 0–2).',
  'Superseries (🔗): fes una sèrie de cada exercici seguit i descansa després dels dos.',
  'Després de la setmana 4: 2 setmanes més pujant càrregues i després 1 setmana de descàrrega (2 sèries per exercici). Després, el bloc 2.',
  'Senyals de fre: la rigidesa muscular difusa l’endemà és normal; una punxada articular, un dolor que empitjora en escalfar o marejos demanen parar eixe exercici i revisar-lo.',
];

export const MUSCLES = [
  'Pit',
  'Esquena',
  'Espatles',
  'Quàdriceps',
  'Isquiotibials i glutis',
  'Bíceps',
  'Tríceps',
  'Bessons',
  'Abdomen',
] as const;

export type Muscle = (typeof MUSCLES)[number];

/** Grup muscular principal de cada exercici (per a comptar sèries setmanals). */
export const MUSCLE_OF: Record<string, Muscle> = {
  esquat: 'Quàdriceps',
  'press-banca': 'Pit',
  'rem-maquina': 'Esquena',
  'romanes-manuelles': 'Isquiotibials i glutis',
  'elevacions-laterals': 'Espatles',
  planxa: 'Abdomen',
  'romanes-barra': 'Isquiotibials i glutis',
  'press-inclinat': 'Pit',
  'jalo-pit': 'Esquena',
  premsa: 'Quàdriceps',
  'curl-biceps': 'Bíceps',
  'extensio-triceps': 'Tríceps',
  gambades: 'Quàdriceps',
  'press-militar': 'Espatles',
  'rem-politja': 'Esquena',
  'curl-femoral': 'Isquiotibials i glutis',
  bessons: 'Bessons',
  abdomen: 'Abdomen',
};

export function muscleOf(id: string): Muscle | undefined {
  return getExercise(id)?.muscle ?? MUSCLE_OF[id];
}
