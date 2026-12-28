// Pes orientatiu per a la primera vegada de cada exercici: prudent, per a algú que torna a entrenar.
// Barra: pes total (barra de 20 kg inclosa). Manuelles: kg per mà. Màquina: kg de la màquina.
// Només és un punt de partida: l'usuari el canvia i, des de la segona sessió, mana el que ha fet de veritat.
import type { Exercise } from '@/data/plan';

const START_KG: Record<string, number | null> = {
  // Barra
  esquat: 40,
  'press-banca': 40,
  'romanes-barra': 40,
  'lib-hip-thrust': 40,
  'lib-press-inclinat-barra': 30,
  'lib-rem-barra': 30,
  'lib-pes-mort': 50,
  'lib-press-militar-barra': 25,
  'lib-curl-barra': 20,
  'lib-press-frances': 20,
  // Manuelles (per mà)
  'lib-press-banca-manuelles': 12,
  'press-inclinat': 10,
  'lib-obertures': 6,
  'lib-rem-manuella': 14,
  'lib-rem-manuelles': 10,
  'lib-rem-pit-recolzat': 10,
  'lib-pullover-manuella': 12,
  'lib-arnold': 8,
  'press-militar': 10,
  'elevacions-laterals': 4,
  'lib-ocells': 4,
  'lib-elevacions-frontals': 4,
  'lib-esquat-goblet': 14,
  'lib-bulgar': 6,
  'lib-pujades-calaix': 6,
  gambades: 6,
  'lib-romanes-una-cama': 10,
  'romanes-manuelles': 12,
  'lib-bessons-manuella': 10,
  'curl-biceps': 8,
  'lib-curl-martell': 8,
  'lib-curl-inclinat': 6,
  'lib-triceps-cap': 10,
  // Màquines i politja
  'rem-maquina': 35,
  'jalo-pit': 35,
  premsa: 60,
  'extensio-triceps': 15,
  'lib-face-pull': 12.5,
  'rem-politja': 30,
  'curl-femoral': 25,
  'lib-creuats-politja': 7.5,
  'lib-laterals-politja': 4,
  bessons: 40,
  'lib-press-pit-maquina': 30,
  'lib-contractora': 25,
  // En les dominades assistides el pes ajuda (més pes = més fàcil): millor tantejar
  'lib-dominades-assistides': null,
  'lib-jalo-estret': 35,
  'lib-pullover-politja': 15,
  'lib-press-espatles-maquina': 20,
  'lib-hack': 40,
  'lib-extensio-quadriceps': 25,
  'lib-abductors': 30,
  'lib-adductors': 30,
  'lib-bessons-dret': 40,
  'lib-bessons-assegut': 30,
  'lib-curl-politja': 15,
  'lib-triceps-corda': 15,
  'lib-pallof': 10,
};

/** Pes orientatiu per a començar (null = sense pes o millor tantejar). */
export function startWeight(ex: Exercise): number | null {
  if (ex.load === 'corporal' || ex.kind === 'time') return null;
  const id = ex.id.startsWith('custom-') ? null : ex.id;
  let kg: number | null;
  if (id && id in START_KG) kg = START_KG[id];
  else if (ex.load === 'barra') kg = ex.accessory ? 20 : 30;
  else if (ex.load === 'manuelles') kg = ex.accessory ? 5 : 8;
  else kg = ex.accessory ? 15 : 30;
  if (kg == null) return null;
  const step = ex.increment > 0 ? ex.increment : 1;
  return Math.max(step, Math.round(kg / step) * step);
}
