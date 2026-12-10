// Llocs d'entrenament (gimnàs, casa...) amb el material que hi ha, i com es canvien els exercicis
// que no es poden fer en un lloc per uns altres que treballen els mateixos músculs.
import type { Exercise, Muscle } from './plan';

export type EquipId =
  | 'rack'
  | 'barra'
  | 'banc'
  | 'manuelles'
  | 'politja'
  | 'premsa'
  | 'maq-rem'
  | 'maq-femoral'
  | 'maq-quadriceps'
  | 'maq-hack'
  | 'maq-pit'
  | 'maq-espatles'
  | 'maq-dominades'
  | 'barra-dominades'
  | 'paralleles'
  | 'maq-bessons'
  | 'maq-abductors'
  | 'banc-lumbar'
  | 'roda'
  | 'eliptica'
  | 'cinta'
  | 'bici';

export const EQUIPMENT: { id: EquipId; label: string; group: string }[] = [
  { id: 'manuelles', label: 'Manuelles', group: 'Pes lliure' },
  { id: 'barra', label: 'Barra i discos', group: 'Pes lliure' },
  { id: 'banc', label: 'Banc (pla i inclinable)', group: 'Pes lliure' },
  { id: 'rack', label: 'Rack o multipower (per a esquat amb barra)', group: 'Pes lliure' },
  { id: 'politja', label: 'Politja (cable)', group: 'Màquines' },
  { id: 'premsa', label: 'Premsa de cames', group: 'Màquines' },
  { id: 'maq-rem', label: 'Màquina de rem', group: 'Màquines' },
  { id: 'maq-femoral', label: 'Màquina de curl femoral', group: 'Màquines' },
  { id: 'maq-quadriceps', label: 'Màquina d’extensió de quàdriceps', group: 'Màquines' },
  { id: 'maq-hack', label: 'Màquina hack', group: 'Màquines' },
  { id: 'maq-pit', label: 'Màquina de pit (press o contractora)', group: 'Màquines' },
  { id: 'maq-espatles', label: 'Màquina de press d’espatles', group: 'Màquines' },
  { id: 'maq-dominades', label: 'Dominades assistides', group: 'Màquines' },
  { id: 'maq-bessons', label: 'Màquina de bessons', group: 'Màquines' },
  { id: 'maq-abductors', label: 'Abductors i adductors', group: 'Màquines' },
  { id: 'barra-dominades', label: 'Barra de dominades', group: 'Altres' },
  { id: 'paralleles', label: 'Paral·leles', group: 'Altres' },
  { id: 'banc-lumbar', label: 'Banc d’hiperextensions', group: 'Altres' },
  { id: 'roda', label: 'Roda abdominal', group: 'Altres' },
  { id: 'eliptica', label: 'El·líptica', group: 'Cardio' },
  { id: 'cinta', label: 'Cinta de córrer', group: 'Cardio' },
  { id: 'bici', label: 'Bici estàtica', group: 'Cardio' },
];

export const ALL_EQUIPMENT: EquipId[] = EQUIPMENT.map((e) => e.id);

export type Place = {
  id: string;
  name: string;
  emoji: string;
  equipment: EquipId[];
  /** Pes màxim de les manuelles que tens (kg per mà); null = sense límit */
  maxDumbbell: number | null;
  /** Canvis triats per a este lloc: exercici del pla → el que fas ací */
  swaps: Record<string, string>;
  /** Pes màxim que pots posar a la barra (barra + discos, kg); null = sense límit */
  maxBarbell?: number | null;
  /** Exercicis que vols alternar (un cada sessió): exercici del pla → opcions */
  alternate?: Record<string, string[]>;
};

export const DEFAULT_PLACES: Place[] = [
  { id: 'gym', name: 'Gimnàs', emoji: '🏋️', equipment: ALL_EQUIPMENT, maxDumbbell: null, swaps: {} },
  { id: 'casa', name: 'Casa', emoji: '🏠', equipment: ['manuelles', 'banc', 'eliptica'], maxDumbbell: 14, swaps: {} },
];

/**
 * Material que necessita cada exercici: cada grup és «un d'estos»; tots els grups són necessaris.
 * Els que no apareixen (o els propis) es poden fer en qualsevol lloc.
 */
const REQ: Record<string, EquipId[][]> = {
  'lib-flexions-inclinades': [['banc']],
  'lib-flexions-declinades': [['banc']],
  esquat: [['rack']],
  'press-banca': [['banc'], ['barra']],
  'rem-maquina': [['maq-rem']],
  'elevacions-laterals': [['manuelles']],
  'romanes-barra': [['barra']],
  'press-inclinat': [['banc'], ['manuelles']],
  'jalo-pit': [['politja']],
  premsa: [['premsa']],
  'curl-biceps': [['manuelles']],
  'extensio-triceps': [['politja']],
  'press-militar': [['manuelles']],
  'rem-politja': [['politja']],
  'curl-femoral': [['maq-femoral']],
  bessons: [['premsa', 'maq-bessons']],
  abdomen: [['politja', 'paralleles']],
  'romanes-manuelles': [['manuelles']],
  'lib-press-banca-manuelles': [['banc'], ['manuelles']],
  'lib-press-pit-maquina': [['maq-pit']],
  'lib-press-inclinat-barra': [['barra'], ['banc'], ['rack']],
  'lib-contractora': [['maq-pit']],
  'lib-obertures': [['banc'], ['manuelles']],
  'lib-creuats-politja': [['politja']],
  'lib-fons': [['paralleles']],
  'lib-dominades': [['barra-dominades']],
  'lib-dominades-assistides': [['maq-dominades']],
  'lib-rem-barra': [['barra']],
  'lib-rem-manuella': [['manuelles']],
  'lib-rem-manuelles': [['manuelles']],
  'lib-rem-pit-recolzat': [['manuelles'], ['banc']],
  'lib-jalo-estret': [['politja']],
  'lib-pullover-politja': [['politja']],
  'lib-pullover-manuella': [['manuelles'], ['banc']],
  'lib-pes-mort': [['barra']],
  'lib-press-militar-barra': [['barra'], ['rack']],
  'lib-press-espatles-maquina': [['maq-espatles']],
  'lib-face-pull': [['politja']],
  'lib-ocells': [['manuelles']],
  'lib-arnold': [['manuelles']],
  'lib-elevacions-frontals': [['manuelles']],
  'lib-laterals-politja': [['politja']],
  'lib-esquat-goblet': [['manuelles']],
  'lib-hack': [['maq-hack']],
  'lib-extensio-quadriceps': [['maq-quadriceps']],
  'lib-bulgar': [['manuelles']],
  'lib-pujades-calaix': [['manuelles'], ['banc']],
  'lib-romanes-una-cama': [['manuelles']],
  'lib-hip-thrust': [['banc'], ['barra']],
  'lib-hiperextensions': [['banc-lumbar']],
  'lib-abductors': [['maq-abductors']],
  'lib-adductors': [['maq-abductors']],
  'lib-bessons-dret': [['maq-bessons']],
  'lib-bessons-assegut': [['maq-bessons']],
  'lib-bessons-manuella': [['manuelles']],
  'lib-curl-barra': [['barra']],
  'lib-curl-martell': [['manuelles']],
  'lib-curl-politja': [['politja']],
  'lib-curl-inclinat': [['manuelles'], ['banc']],
  'lib-press-frances': [['barra'], ['banc']],
  'lib-triceps-cap': [['manuelles']],
  'lib-fons-banc': [['banc']],
  'lib-triceps-corda': [['politja']],
  'lib-roda': [['roda']],
  'lib-pallof': [['politja']],
};

/** Millors alternatives per a cada exercici, en ordre de preferència (com ho triaria un entrenador). */
const PREFER: Record<string, string[]> = {
  esquat: ['lib-hack', 'premsa', 'lib-esquat-goblet', 'lib-bulgar'],
  'press-banca': ['lib-press-banca-manuelles', 'lib-press-pit-maquina', 'lib-flexions'],
  'rem-maquina': ['rem-politja', 'lib-rem-pit-recolzat', 'lib-rem-barra', 'lib-rem-manuelles', 'lib-rem-manuella'],
  'rem-politja': ['rem-maquina', 'lib-rem-manuelles', 'lib-rem-pit-recolzat', 'lib-rem-manuella', 'lib-rem-barra'],
  'jalo-pit': ['lib-dominades-assistides', 'lib-jalo-estret', 'lib-dominades', 'lib-pullover-manuella', 'lib-rem-manuella'],
  'lib-jalo-estret': ['jalo-pit', 'lib-dominades-assistides', 'lib-dominades', 'lib-pullover-manuella'],
  'lib-dominades-assistides': ['jalo-pit', 'lib-dominades', 'lib-pullover-manuella', 'lib-rem-manuella'],
  premsa: ['lib-hack', 'lib-bulgar', 'lib-esquat-goblet', 'gambades'],
  'lib-hack': ['premsa', 'lib-bulgar', 'lib-esquat-goblet'],
  'lib-extensio-quadriceps': ['lib-bulgar', 'gambades', 'lib-esquat-goblet'],
  'curl-femoral': ['lib-romanes-una-cama', 'romanes-manuelles', 'lib-hiperextensions'],
  'romanes-barra': ['romanes-manuelles', 'lib-romanes-una-cama'],
  'romanes-manuelles': ['romanes-barra', 'lib-romanes-una-cama'],
  'lib-hip-thrust': ['lib-pont-una-cama', 'lib-pont-glutis', 'lib-romanes-una-cama'],
  'extensio-triceps': ['lib-triceps-corda', 'lib-triceps-cap', 'lib-press-frances', 'lib-fons-banc'],
  'lib-triceps-corda': ['extensio-triceps', 'lib-triceps-cap', 'lib-press-frances', 'lib-fons-banc'],
  'curl-biceps': ['lib-curl-martell', 'lib-curl-politja', 'lib-curl-barra'],
  'lib-curl-politja': ['curl-biceps', 'lib-curl-martell', 'lib-curl-barra'],
  'lib-face-pull': ['lib-ocells'],
  'lib-creuats-politja': ['lib-contractora', 'lib-flexions', 'lib-obertures'],
  'lib-flexions': ['lib-flexions-declinades', 'lib-flexions-inclinades', 'lib-flexions-diamant', 'lib-press-banca-manuelles'],
  'lib-press-pit-maquina': ['press-banca', 'lib-press-banca-manuelles', 'lib-flexions'],
  'lib-laterals-politja': ['elevacions-laterals'],
  'elevacions-laterals': ['lib-laterals-politja'],
  'lib-press-espatles-maquina': ['press-militar', 'lib-press-militar-barra', 'lib-arnold', 'lib-flexions-pica'],
  'press-militar': ['lib-press-espatles-maquina', 'lib-arnold', 'lib-press-militar-barra', 'lib-flexions-pica'],
  bessons: ['lib-bessons-dret', 'lib-bessons-assegut', 'lib-bessons-manuella'],
  'lib-bessons-assegut': ['bessons', 'lib-bessons-dret', 'lib-bessons-manuella'],
  'lib-bessons-dret': ['bessons', 'lib-bessons-assegut', 'lib-bessons-manuella'],
  abdomen: ['lib-crunch', 'lib-dead-bug', 'lib-roda'],
  'lib-pallof': ['lib-planxa-lateral', 'lib-dead-bug'],
};

/** Es pot fer este exercici amb el material del lloc? */
export function canDo(id: string, place: Place | null | undefined): boolean {
  if (!place) return true;
  const req = REQ[id];
  if (!req) return true;
  return req.every((group) => group.some((e) => place.equipment.includes(e)));
}

/** Material que falta per a un exercici (per a explicar-ho). */
export function missingFor(id: string, place: Place): string[] {
  const req = REQ[id] ?? [];
  return req
    .filter((g) => !g.some((e) => place.equipment.includes(e)))
    .map((g) => g.map((e) => EQUIPMENT.find((x) => x.id === e)?.label ?? e).join(' o '));
}

/**
 * Alternatives d'un exercici que es poden fer en el lloc: primer les recomanades, després
 * qualsevol del mateix múscul (de les mateixes característiques: principal o accessori).
 */
export function alternativesFor(
  ex: Exercise,
  place: Place | null | undefined,
  all: Exercise[],
  muscleOf: (id: string) => Muscle | undefined,
  exclude: string[] = [],
  /** Es proposen al final (p. ex. els que ja fas un altre dia del pla, per a no repetir) */
  avoid: string[] = [],
): Exercise[] {
  const muscle = ex.muscle ?? muscleOf(ex.id);
  const ok = (e: Exercise) => e.id !== ex.id && !exclude.includes(e.id) && canDo(e.id, place);
  const byId = new Map(all.map((e) => [e.id, e]));
  const preferred = (PREFER[ex.id] ?? []).map((id) => byId.get(id)).filter((e): e is Exercise => !!e && ok(e));
  const sameMuscle = all
    .filter((e) => ok(e) && !preferred.includes(e) && muscle && (e.muscle ?? muscleOf(e.id)) === muscle)
    .sort((a, b) => Number(!!a.accessory !== !!ex.accessory) - Number(!!b.accessory !== !!ex.accessory));
  const list = [...preferred, ...sameMuscle];
  return avoid.length ? [...list.filter((e) => !avoid.includes(e.id)), ...list.filter((e) => avoid.includes(e.id))] : list;
}
