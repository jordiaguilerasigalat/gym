// Rutines guiades (escalfament, estiraments i mobilitat): passos i segons de cada un.
export type StepImage = 'figura-4';
export type Step = { text: string; sec: number; img?: StepImage };

const FIGURE_4: StepImage = 'figura-4';

export const WARMUP_STEPS: Step[] = [
  { text: 'Bici, cinta o el·líptica suau, a ritme còmode (o caminar per casa)', sec: 180 },
  { text: 'Cercles d’espatles: 10 cap avant i 10 cap arrere', sec: 30 },
  { text: 'Gat-camell a quatre grapes: arredonir i arquejar l’esquena a poc a poc', sec: 30 },
  { text: 'Balancejos de cama dreta (avant i arrere)', sec: 25 },
  { text: 'Balancejos de cama esquerra (avant i arrere)', sec: 25 },
  { text: 'Rotacions de tronc de peu, braços relaxats', sec: 25 },
  { text: 'Esquats sense pes, lents i profunds', sec: 40 },
];

export const COOLDOWN_STEPS: Step[] = [
  { text: 'Quàdriceps cama dreta: de peu, porta el taló al cul', sec: 30 },
  { text: 'Quàdriceps cama esquerra', sec: 30 },
  { text: 'Isquiotibials: cama dreta estirada en un banc, inclina’t amb l’esquena recta', sec: 30 },
  { text: 'Isquiotibials: cama esquerra', sec: 30 },
  {
    text: 'Glutis dret (figura 4): tombat panxa amunt, posa el turmell dret sobre el genoll esquerre (les cames fan un 4) i porta la cuixa esquerra cap al pit. També es pot fer assegut en un banc, inclinant-te avant',
    sec: 30,
    img: FIGURE_4,
  },
  { text: 'Glutis esquerre (figura 4): ara el turmell esquerre sobre el genoll dret', sec: 30, img: FIGURE_4 },
  { text: 'Pit: avantbraç en el marc d’una porta i gira el cos cap a fora (cada costat 15 s)', sec: 30 },
  { text: 'Esquena: agafa’t a una barra o columna i tira el maluc arrere', sec: 30 },
  { text: 'Respiració lenta: 4 s agafant aire, 6 s traient-lo', sec: 60 },
];

/** Dies de descans: uns 10 minuts per a malucs, esquena i espatles (el que més es carrega amb el pla). */
export const MOBILITY_STEPS: Step[] = [
  { text: 'Respiració: 5 respiracions lentes, panxa amunt i genolls doblegats', sec: 45 },
  { text: 'Gat-camell a quatre grapes: arredonir i arquejar l’esquena a poc a poc', sec: 45 },
  { text: 'Fil de l’agulla: a quatre grapes, passa el braç dret per davall del cos i gira', sec: 40 },
  { text: 'Fil de l’agulla: braç esquerre', sec: 40 },
  { text: 'Gambada baixa amb el genoll dret a terra: empeny el maluc avant (flexor del maluc)', sec: 45 },
  { text: 'Gambada baixa: genoll esquerre a terra', sec: 45 },
  { text: '90/90 a terra: gira els genolls d’un costat a l’altre a poc a poc', sec: 60 },
  { text: 'Esquat profund agafat a una porta o columna, talons a terra', sec: 45 },
  { text: 'Pont de glutis lent: puja, aguanta 2 s dalt i baixa', sec: 45 },
  { text: 'Àngels a la paret: esquena a la paret, puja i baixa els braços sense separar-los', sec: 45 },
  { text: 'Estirament de pit a la porta (cada costat la meitat del temps)', sec: 40 },
  { text: 'Isquiotibials tombat: cama estirada amunt amb una tovallola (cada cama la meitat)', sec: 60 },
  { text: 'Postura del xiquet: braços avant i respiració lenta', sec: 60 },
];


/** Durada total d'una rutina, en segons. */
export const routineSec = (steps: Step[]) => steps.reduce((n, s) => n + s.sec, 0);
