// Biblioteca d'exercicis per a afegir o canviar en el pla. Els valors són un punt de partida:
// després es poden ajustar (sèries, repeticions, descans, increment) en l'editor del pla.
import type { Exercise, LoadType, Muscle } from './plan';

type Opts = Partial<Pick<Exercise, 'kind' | 'perSide' | 'sets' | 'repMin' | 'repMax' | 'restSec' | 'increment' | 'cue' | 'accessory'>>;

function ex(id: string, name: string, muscle: Muscle, load: LoadType, o: Opts = {}): Exercise {
  const big = load === 'barra';
  return {
    id,
    name,
    muscle,
    load,
    kind: o.kind ?? 'reps',
    perSide: o.perSide,
    sets: o.sets ?? 3,
    repMin: o.repMin ?? (big ? 6 : 8),
    repMax: o.repMax ?? (big ? 8 : 12),
    restSec: o.restSec ?? (big ? 120 : 90),
    increment: o.increment ?? (load === 'manuelles' ? 1 : load === 'corporal' ? 0 : 2.5),
    start:
      load !== 'corporal'
        ? 'Tanteja amb un pes còmode'
        : o.kind === 'time'
          ? 'Sense pes: aguanta el temps que pugues amb bona postura'
          : 'Sense pes: les repeticions que et isquen amb bona tècnica',
    warmup: [],
    cue: o.cue,
    accessory: o.accessory,
  };
}

const acc: Opts = { repMin: 10, repMax: 15, restSec: 60, accessory: true };

export const LIBRARY: Exercise[] = [
  // Pit
  ex('lib-press-banca-manuelles', 'Press de banca amb manuelles', 'Pit', 'manuelles'),
  ex('lib-press-pit-maquina', 'Press de pit en màquina', 'Pit', 'maquina'),
  ex('lib-press-inclinat-barra', 'Press inclinat amb barra', 'Pit', 'barra'),
  ex('lib-contractora', 'Contractora (pec deck)', 'Pit', 'maquina', acc),
  ex('lib-obertures', 'Obertures amb manuelles', 'Pit', 'manuelles', acc),
  ex('lib-creuats-politja', 'Creuats en politja', 'Pit', 'maquina', acc),
  ex('lib-flexions', 'Flexions', 'Pit', 'corporal', { repMin: 8, repMax: 15 }),
  ex('lib-flexions-inclinades', 'Flexions inclinades (mans en un banc)', 'Pit', 'corporal', { repMin: 10, repMax: 15 }),
  ex('lib-flexions-declinades', 'Flexions declinades (peus en un banc)', 'Pit', 'corporal', { repMin: 6, repMax: 12 }),
  ex('lib-flexions-diamant', 'Flexions diamant (mans juntes)', 'Tríceps', 'corporal', { repMin: 6, repMax: 12 }),
  ex('lib-fons', 'Fons en paral·leles', 'Pit', 'corporal', { repMin: 6, repMax: 12 }),
  // Esquena
  ex('lib-dominades', 'Dominades', 'Esquena', 'corporal', { repMin: 4, repMax: 8, restSec: 120 }),
  ex('lib-dominades-assistides', 'Dominades assistides en màquina', 'Esquena', 'maquina'),
  ex('lib-rem-barra', 'Rem amb barra', 'Esquena', 'barra'),
  ex('lib-rem-manuella', 'Rem amb manuella a una mà', 'Esquena', 'manuelles', { perSide: true }),
  ex('lib-rem-manuelles', 'Rem inclinat amb dues manuelles', 'Esquena', 'manuelles'),
  ex('lib-rem-pit-recolzat', 'Rem amb manuelles i el pit recolzat al banc inclinat', 'Esquena', 'manuelles'),
  ex('lib-jalo-estret', 'Jaló amb agarre estret', 'Esquena', 'maquina'),
  ex('lib-pullover-politja', 'Pullover en politja', 'Esquena', 'maquina', acc),
  ex('lib-pullover-manuella', 'Pullover amb manuella al banc', 'Esquena', 'manuelles', { repMin: 10, repMax: 15, restSec: 60 }),
  ex('lib-pes-mort', 'Pes mort convencional', 'Isquiotibials i glutis', 'barra', { repMin: 5, repMax: 6, restSec: 150, increment: 5 }),
  // Espatles
  ex('lib-press-militar-barra', 'Press militar amb barra', 'Espatles', 'barra'),
  ex('lib-arnold', 'Press Arnold amb manuelles', 'Espatles', 'manuelles', { repMin: 8, repMax: 12 }),
  ex('lib-flexions-pica', 'Flexions en pica (espatles)', 'Espatles', 'corporal', { repMin: 6, repMax: 12 }),
  ex('lib-press-espatles-maquina', 'Press d’espatles en màquina', 'Espatles', 'maquina'),
  ex('lib-face-pull', 'Face pull en politja', 'Espatles', 'maquina', { ...acc, repMin: 12, repMax: 15 }),
  ex('lib-ocells', 'Elevacions posteriors (ocells)', 'Espatles', 'manuelles', { ...acc, repMin: 12, repMax: 15 }),
  ex('lib-elevacions-frontals', 'Elevacions frontals', 'Espatles', 'manuelles', acc),
  ex('lib-laterals-politja', 'Elevacions laterals en politja', 'Espatles', 'maquina', { ...acc, perSide: true }),
  // Cames
  ex('lib-esquat-goblet', 'Esquat goblet', 'Quàdriceps', 'manuelles', { repMin: 8, repMax: 12, increment: 2 }),
  ex('lib-hack', 'Esquat hack en màquina', 'Quàdriceps', 'maquina', { repMin: 8, repMax: 10, restSec: 120, increment: 5 }),
  ex('lib-extensio-quadriceps', 'Extensió de quàdriceps', 'Quàdriceps', 'maquina', acc),
  ex('lib-bulgar', 'Esquat búlgar', 'Quàdriceps', 'manuelles', { perSide: true }),
  ex('lib-pujades-calaix', 'Pujades a calaix', 'Quàdriceps', 'manuelles', { perSide: true }),
  ex('lib-romanes-una-cama', 'Pes mort romanés a una cama amb manuella', 'Isquiotibials i glutis', 'manuelles', { perSide: true, repMin: 8, repMax: 12 }),
  ex('lib-hip-thrust', 'Hip thrust', 'Isquiotibials i glutis', 'barra', { repMin: 8, repMax: 10, increment: 5 }),
  ex('lib-pont-glutis', 'Pont de glutis', 'Isquiotibials i glutis', 'corporal', { repMin: 12, repMax: 15, restSec: 60 }),
  ex('lib-pont-una-cama', 'Pont de glutis a una cama', 'Isquiotibials i glutis', 'corporal', { perSide: true, repMin: 8, repMax: 15, restSec: 60 }),
  ex('lib-hiperextensions', 'Hiperextensions', 'Isquiotibials i glutis', 'corporal', acc),
  ex('lib-abductors', 'Abductors en màquina', 'Isquiotibials i glutis', 'maquina', { ...acc, repMin: 12, repMax: 15 }),
  ex('lib-adductors', 'Adductors en màquina', 'Quàdriceps', 'maquina', { ...acc, repMin: 12, repMax: 15 }),
  ex('lib-bessons-dret', 'Bessons dret en màquina', 'Bessons', 'maquina', { ...acc, repMin: 12, repMax: 15, increment: 5 }),
  ex('lib-bessons-manuella', 'Bessons dret amb manuella (en un esglaó)', 'Bessons', 'manuelles', { ...acc, perSide: true, repMin: 12, repMax: 20 }),
  ex('lib-bessons-assegut', 'Bessons assegut', 'Bessons', 'maquina', { ...acc, repMin: 12, repMax: 15 }),
  // Braços
  ex('lib-curl-barra', 'Curl de bíceps amb barra', 'Bíceps', 'barra', { repMin: 8, repMax: 12, restSec: 60, accessory: true }),
  ex('lib-curl-martell', 'Curl martell', 'Bíceps', 'manuelles', acc),
  ex('lib-curl-politja', 'Curl de bíceps en politja', 'Bíceps', 'maquina', acc),
  ex('lib-curl-inclinat', 'Curl inclinat amb manuelles', 'Bíceps', 'manuelles', acc),
  ex('lib-press-frances', 'Press francés', 'Tríceps', 'barra', { repMin: 8, repMax: 12, restSec: 60, accessory: true }),
  ex('lib-triceps-cap', 'Extensió de tríceps sobre el cap', 'Tríceps', 'manuelles', acc),
  ex('lib-fons-banc', 'Fons en banc', 'Tríceps', 'corporal', acc),
  ex('lib-triceps-corda', 'Extensió de tríceps amb corda', 'Tríceps', 'maquina', acc),
  // Abdomen
  ex('lib-crunch', 'Crunch abdominal', 'Abdomen', 'corporal', { ...acc, repMin: 12, repMax: 20 }),
  ex('lib-planxa-lateral', 'Planxa lateral', 'Abdomen', 'corporal', { kind: 'time', perSide: true, repMin: 20, repMax: 40, restSec: 45, accessory: true }),
  ex('lib-roda', 'Roda abdominal', 'Abdomen', 'corporal', { ...acc, repMin: 6, repMax: 12 }),
  ex('lib-pallof', 'Press Pallof', 'Abdomen', 'maquina', { ...acc, perSide: true }),
  ex('lib-dead-bug', 'Dead bug', 'Abdomen', 'corporal', { ...acc, perSide: true }),
];
