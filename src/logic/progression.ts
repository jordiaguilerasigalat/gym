import { startWeight } from './start-weights';
import type { Exercise } from '@/data/plan';
import type { ExerciseLog, SetKind, SetLog, Workout } from '@/data/types';
import { fmtKg, fmtNum } from './format';

export type LastEntry = { log: ExerciseLog; workout: Workout };

/** Sèries que compten per a progressar i per als rècords (sense escalfament ni descendents). */
export function workSets(sets: SetLog[]): SetLog[] {
  return sets.filter((s) => s.kind !== 'warmup' && s.kind !== 'drop');
}

/** Sèries que compten per al volum (sense escalfament). */
export function effectiveSets(sets: SetLog[]): SetLog[] {
  return sets.filter((s) => s.kind !== 'warmup');
}

/** Mitjana de RIR de les sèries de treball (null si no se n'ha apuntat cap). */
export function avgRir(sets: SetLog[]): number | null {
  const r = workSets(sets).map((s) => s.rir).filter((v): v is number => v != null);
  return r.length ? r.reduce((a, b) => a + b, 0) / r.length : null;
}

/** Últims registres d'un exercici (el més recent primer), només amb sèries fetes. */
export function lastLogs(workouts: Workout[], exerciseId: string, n = 2): LastEntry[] {
  const out: LastEntry[] = [];
  const sorted = [...workouts].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
  for (const w of sorted) {
    const log = w.exercises.find((e) => e.exerciseId === exerciseId);
    if (log && workSets(log.sets).length > 0) out.push({ log, workout: w });
    if (out.length >= n) break;
  }
  return out;
}

export function lastLog(workouts: Workout[], exerciseId: string): LastEntry[] {
  return lastLogs(workouts, exerciseId, 2);
}

export function maxWeight(sets: SetLog[]): number {
  return sets.reduce((m, s) => Math.max(m, s.weight), 0);
}

/** 1RM estimat (fórmula d'Epley). */
export function e1rm(s: SetLog): number {
  if (s.weight <= 0 || s.reps <= 0) return 0;
  return s.reps === 1 ? s.weight : s.weight * (1 + s.reps / 30);
}

export function bestE1rm(sets: SetLog[]): number {
  return sets.reduce((m, s) => Math.max(m, e1rm(s)), 0);
}

export function volume(sets: SetLog[]): number {
  return sets.reduce((sum, s) => sum + s.weight * s.reps, 0);
}

/** `detail`: inclou escalfament i RIR (per a l'historial). */
export function formatSets(ex: Exercise, sets: SetLog[], detail = false): string {
  return sets
    .filter((s) => detail || s.kind !== 'warmup')
    .map((s) => {
      const reps = s.left != null && s.right != null && s.left !== s.right ? `${fmtNum(s.left)}/${fmtNum(s.right)}` : fmtNum(s.reps);
      const amount = ex.kind === 'time' ? `${reps} s` : reps;
      const tag = s.kind === 'warmup' ? 'e ' : s.kind === 'drop' ? '↓' : s.kind === 'failure' ? '!' : '';
      const rir = detail && s.rir != null ? ` (RIR ${s.rir})` : '';
      return tag + (s.weight > 0 ? `${fmtNum(s.weight)}×${amount}` : amount) + rir;
    })
    .join(' · ');
}

export type Suggestion = {
  /** Pes proposat per a hui (null = cap proposta). */
  weight: number | null;
  tone: 'first' | 'up' | 'keep' | 'warn';
  text: string;
  pain: boolean;
};

const unit = (ex: Exercise) => (ex.load === 'manuelles' ? ' per mà' : '');

/** Variant següent, més difícil, per als exercicis de pes corporal (no s'hi pot afegir pes fàcilment). */
const HARDER: { [id: string]: string } = {
  'lib-flexions-inclinades': 'flexions normals',
  'lib-flexions': 'flexions declinades (peus en un banc)',
  'lib-flexions-diamant': 'flexions declinades (peus en un banc)',
  'lib-fons-banc': 'fons en paral·leles',
  'lib-pont-glutis': 'pont de glutis a una cama',
  'lib-crunch': 'roda abdominal',
};

/** Consell per a progressar quan no es puja pes: més repeticions, més lent o una variant més difícil. */
export function bodyweightTip(ex: Exercise): string {
  const next = HARDER[ex.id];
  return next
    ? `passa a ${next} amb «⇄ Canviar exercici», o fes-les més lentes (baixa en 3 s)`
    : 'baixa més lent (3 s) i fes una pausa d’1 s abaix, o tria una variant més difícil amb «⇄ Canviar exercici»';
}

/** Pes corporal sense llast: no hi ha kg que pujar. */
const noLoad = (ex: Exercise, w: number) => ex.load === 'corporal' && w <= 0;

/** Doble progressió aplicada exercici a exercici. */
/**
 * Pes per a hui. Si fa temps que no fas l'exercici, es baixa per a tornar sense risc:
 * 15–28 dies → un 10 % menys; 29 dies o més → un 20 % menys (i es recupera en 1–3 sessions).
 */
export function suggestFor(ex: Exercise, history: LastEntry[], now = Date.now()): Suggestion {
  const base = suggestBase(ex, history);
  const last = history[0];
  if (!last || base.weight == null || ex.kind === 'time') return base;
  const gap = Math.floor((now - new Date(last.workout.finishedAt).getTime()) / 86_400_000);
  if (gap < 15) return base;
  const cut = gap >= 29 ? 0.2 : 0.1;
  const step = ex.increment > 0 ? ex.increment : 1;
  const ref = Math.min(base.weight, maxWeight(workSets(last.log.sets)) || base.weight);
  const weight = Math.max(step, Math.round((ref * (1 - cut)) / step) * step);
  return {
    ...base,
    weight,
    tone: 'keep',
    text: `Fa ${gap} dies que no el fas: torna amb ${String(weight).replace('.', ',')} kg (un ${cut * 100} % menys) i busca el sostre de repeticions. En 1–3 sessions tornaràs on estaves.`,
  };
}

function suggestBase(ex: Exercise, history: LastEntry[]): Suggestion {
  const last = history[0];
  if (!last) {
    const kg = startWeight(ex);
    return {
      weight: kg,
      tone: 'first',
      text:
        kg != null
          ? `Primera vegada: comença amb uns ${String(kg).replace('.', ',')} kg (orientatiu). Si la primera sèrie et sembla massa fàcil o massa dura, canvia’l: des de la pròxima vegada, l’app s’ajusta al que hages fet.`
          : `Primera vegada: tanteja amb tècnica neta. Inici recomanat: ${ex.start}.`,
      pain: false,
    };
  }

  const sets = workSets(last.log.sets);
  const pain = !!last.log.pain;
  const rir = avgRir(last.log.sets);
  const w = maxWeight(sets);
  const reps = sets.map((s) => s.reps);
  const allTop = reps.every((r) => r >= ex.repMax);
  const anyBelow = reps.some((r) => r < ex.repMin);

  if (ex.kind === 'time') {
    if (allTop) {
      return {
        weight: w || null,
        tone: 'up',
        text: `Has arribat a ${ex.repMax} s en totes les sèries: prova +5–10 s o una variant més difícil.`,
        pain,
      };
    }
    return { weight: w || null, tone: 'keep', text: 'Intenta aguantar +5 s en cada sèrie.', pain };
  }

  if (allTop) {
    if (w <= 0 || ex.increment <= 0) {
      return {
        weight: null,
        tone: 'up',
        text: noLoad(ex, w)
          ? `Has arribat a ${ex.repMax} reps en totes les sèries! Per a seguir progressant: ${bodyweightTip(ex)}.`
          : `Has arribat a ${ex.repMax} reps en totes les sèries: afig pes o fes una variant més difícil.`,
        pain,
      };
    }
    // Si et sobraven moltes repeticions (RIR 3 o més), es pot pujar el doble
    const easy = rir != null && rir >= 3 && ex.load !== 'manuelles';
    const next = w + ex.increment * (easy ? 2 : 1);
    return {
      weight: next,
      tone: 'up',
      text: easy
        ? `Sostre del rang i et sobraven reps (RIR ${fmtNum(Math.round(rir * 10) / 10)}): puja a ${fmtKg(next)}${unit(ex)} i torna a ${ex.repMin} reps.`
        : `Sostre del rang en totes les sèries! Puja a ${fmtKg(next)}${unit(ex)} i torna a ${ex.repMin} reps.`,
      pain,
    };
  }

  if (anyBelow) {
    const prev = history[1];
    const prevSets = prev ? workSets(prev.log.sets) : [];
    const prevBelow = prev && maxWeight(prevSets) === w && prevSets.some((s) => s.reps < ex.repMin);
    if (prevBelow && w > 0) {
      const lower = Math.round((w * 0.9) / 0.5) * 0.5;
      return {
        weight: lower,
        tone: 'warn',
        text: `Dos dies seguits per davall de ${ex.repMin} reps amb ${fmtKg(w)}: baixa a ${fmtKg(lower)}${unit(ex)} i torna a pujar.`,
        pain,
      };
    }
    return {
      weight: w || null,
      tone: 'keep',
      text: noLoad(ex, w)
        ? `Intenta arribar a ${ex.repMin} reps en totes les sèries. Si et costa molt, fes-ne una variant més fàcil (per exemple, amb les mans més altes).`
        : `Mantín ${w > 0 ? fmtKg(w) + unit(ex) : 'la càrrega'} i intenta arribar a ${ex.repMin} reps en totes les sèries.`,
      pain,
    };
  }

  const target = reps.map((r) => Math.min(ex.repMax, r + 1)).join(' · ');
  return {
    weight: w || null,
    tone: 'keep',
    text: noLoad(ex, w) ? `Suma 1 rep on pugues. Objectiu: ${target}.` : `Mantín ${w > 0 ? fmtKg(w) + unit(ex) : 'la càrrega'} i suma 1 rep on pugues. Objectiu: ${target}.`,
    pain,
  };
}

export type Record = { exerciseId: string; value: number; previous: number };

/** Rècords de 1RM estimat d'un entrenament respecte a tots els anteriors. */
export function findRecords(workout: Workout, previous: Workout[]): Record[] {
  const out: Record[] = [];
  for (const log of workout.exercises) {
    const now = bestE1rm(workSets(log.sets));
    if (now <= 0) continue;
    let before = 0;
    for (const w of previous) {
      if (w.id === workout.id) continue;
      const l = w.exercises.find((e) => e.exerciseId === log.exerciseId);
      if (l) before = Math.max(before, bestE1rm(workSets(l.sets)));
    }
    if (before > 0 && now > before + 0.01) out.push({ exerciseId: log.exerciseId, value: now, previous: before });
  }
  return out;
}

/** Millor 1RM estimat d'un exercici en tot l'historial. */
export function bestEverE1rm(workouts: Workout[], exerciseId: string): number {
  let best = 0;
  for (const w of workouts) {
    const l = w.exercises.find((e) => e.exerciseId === exerciseId);
    if (l) best = Math.max(best, bestE1rm(workSets(l.sets)));
  }
  return best;
}

/** Variant més exigent quan ja no es pot pujar pes (manuelles o barra al màxim). */
const HARDER_LOADED: { [id: string]: string } = {
  'lib-esquat-goblet': 'l’esquat búlgar',
  gambades: 'l’esquat búlgar (peu de darrere al banc)',
  'lib-bulgar': 'l’esquat búlgar amb el peu de davant elevat (més recorregut)',
  'romanes-manuelles': 'el pes mort romanés a una cama',
  'lib-romanes-una-cama': 'el pes mort romanés a una cama amb pausa de 2 s a baix',
  'lib-hip-thrust': 'el pont de glutis a una cama',
  'lib-pont-glutis': 'el pont de glutis a una cama',
  'lib-press-banca-manuelles': 'les flexions declinades (peus al banc), o el press amb una manuella i després l’altra',
  'lib-rem-manuelles': 'el rem amb el pit recolzat al banc inclinat (sense poder fer trampa)',
  'lib-rem-manuella': 'el rem amb el pit recolzat al banc inclinat',
  'press-militar': 'el press Arnold o les flexions en pica',
  'lib-arnold': 'les flexions en pica',
};

export type CapStep = {
  /** 1–4: el pas de l'escala; 5: escala acabada */
  step: 1 | 2 | 3 | 4 | 5;
  title: string;
  text: string;
  /** Recordatori curt per a cada sèrie (null si no cal) */
  cue: string | null;
  /** Este pas afig una sèrie */
  extraSet: boolean;
};

/**
 * Escala per a seguir progressant quan el pes ja és el màxim que tens (p. ex. manuelles de 14 kg).
 * Cada sessió al màxim en què arribes al sostre de repeticions en totes les sèries puja un pas:
 * 1) arribar al sostre, 2) baixar en 3 s, 3) 3 s + pausa d'1 s, 4) una sèrie més, 5) variant més difícil.
 */
export function capStep(ex: Exercise, workouts: Workout[], cap: number | null): CapStep | null {
  if (cap == null || ex.kind !== 'reps') return null;
  const logs = lastLogs(workouts, ex.id, 20);
  let atCap = 0;
  let tops = 0;
  for (const { log } of logs) {
    const ws = workSets(log.sets);
    if (maxWeight(ws) < cap) break;
    atCap++;
    if (ws.length >= Math.min(ex.sets, 3) && ws.every((s) => s.reps >= ex.repMax)) tops++;
  }
  if (atCap === 0) return null;
  const kg = `${fmtNum(cap)} kg`;
  const top = `${ex.repMax} reps en totes les sèries`;
  const extra = ex.sets < 4;
  switch (Math.min(tops, 4)) {
    case 0:
      return { step: 1, title: 'Pas 1 de 4 · Repeticions', text: `Ja treballes amb el màxim (${kg}). Primer objectiu: ${top}.`, cue: null, extraSet: false };
    case 1:
      return { step: 2, title: 'Pas 2 de 4 · Baixar lent', text: `Ja fas ${top} amb ${kg}. Ara baixa en 3 segons cada repetició (puja normal). Quan tornes a arribar a ${top}, passaràs al pas següent.`, cue: '⏬ Baixa en 3 s', extraSet: false };
    case 2:
      return { step: 3, title: 'Pas 3 de 4 · Pausa', text: `Ara: baixa en 3 segons i aguanta 1 segon a baix, sense rebotar. Objectiu: ${top}.`, cue: '⏬ 3 s baixant + 1 s de pausa', extraSet: false };
    case 3:
      return extra
        ? { step: 4, title: 'Pas 4 de 4 · Una sèrie més', text: `Hui fas ${ex.sets + 1} sèries (una més), amb 3 s baixant i pausa. Objectiu: ${ex.repMax} reps en totes.`, cue: '⏬ 3 s baixant + 1 s de pausa', extraSet: true }
        : { step: 4, title: 'Pas 4 de 4 · Pausa més llarga', text: `Baixa en 4 segons i aguanta 2 segons a baix. Objectiu: ${top}.`, cue: '⏬ 4 s baixant + 2 s de pausa', extraSet: false };
    default: {
      const next = HARDER_LOADED[ex.id];
      return {
        step: 5,
        title: 'Escala completada 💪',
        text: `${next ? `Passa a ${next} amb «⇄ Canviar».` : 'Passa a una variant més difícil amb «⇄ Canviar».'} O, si ja tens manuelles més pesades, posa-ho en Ajustos → Llocs d’entrenament i tornaràs a pujar pes.`,
        cue: '⏬ 3 s baixant + 1 s de pausa',
        extraSet: extra,
      };
    }
  }
}

export type StallAdvice = {
  /** Sessions seguides amb el mateix pes sense guanyar repeticions */
  sessions: number;
  kind: 'apura' | 'reinici' | 'serie' | 'variant';
  text: string;
  /** Pes proposat per a hui (reinici) */
  weight?: number;
  /** Hui es fa una sèrie més */
  extraSet: boolean;
};

/**
 * Estancament d'un exercici concret: 3 sessions o més seguides amb el mateix pes i sense guanyar
 * repeticions. Proposa la solució segons el cas: apurar més (si et sobrava molt), reiniciar un 10 %
 * per davall (si vas al límit), una sèrie més, o canviar de variant si fa 5 sessions o més.
 * No s'usa al pes màxim que tens (d'això s'encarrega l'escala) ni sense pes.
 */
export function stallAdvice(ex: Exercise, workouts: Workout[], opts: { cap?: number | null; variant?: string | null } = {}): StallAdvice | null {
  if (ex.kind !== 'reps') return null;
  const h = lastLogs(workouts, ex.id, 8);
  if (h.length < 3) return null;
  const top = maxWeight(workSets(h[0].log.sets));
  if (top <= 0 || (opts.cap != null && top >= opts.cap)) return null;
  let run = 0;
  for (const e of h) {
    if (maxWeight(workSets(e.log.sets)) !== top) break;
    run++;
  }
  if (run < 3) return null;
  const reps = (e: LastEntry) => workSets(e.log.sets).filter((s) => s.weight === top).reduce((n, s) => n + s.reps, 0);
  // Si en este temps han pujat les repeticions, no està estancat: va lent però va
  if (reps(h[0]) > reps(h[run - 1])) return null;
  // Una sessió de descàrrega no compta com a estancament
  if (h.slice(0, run).some((e) => e.workout.deload)) return null;
  const kg = (n: number) => `${fmtNum(n)} kg`;
  const rir = avgRir(h[0].log.sets);
  const belowMin = workSets(h[0].log.sets).some((s) => s.reps < ex.repMin);
  const sessions = run;
  const head = `📉 Fa ${run} sessions amb ${kg(top)} sense guanyar repeticions.`;
  if (run >= 5 && opts.variant)
    return {
      sessions,
      kind: 'variant',
      text: `${head} El cos s’ha acostumat: canvia a ${opts.variant} durant 4–6 setmanes amb «⇄ Canviar» i després hi tornes amb més força.`,
      extraSet: false,
    };
  if (rir != null && rir >= 3)
    return { sessions, kind: 'apura', text: `${head} Però et quedaven ${fmtNum(rir)} repeticions en recambra: tens marge. Hui apura fins a deixar-ne només 1–2.`, extraSet: false };
  if ((rir != null && rir <= 1) || belowMin) {
    const step = ex.increment > 0 ? ex.increment : 1;
    const weight = Math.max(step, Math.floor((top * 0.9) / step) * step);
    if (weight < top)
      return {
        sessions,
        kind: 'reinici',
        weight,
        text: `${head} Vas al límit: fes un pas arrere per a agafar carrera. Hui ${kg(weight)} (un 10 % menys) amb bona tècnica i torna a pujar a poc a poc; en 2–3 setmanes passaràs de ${kg(top)}.`,
        extraSet: false,
      };
  }
  if (ex.sets < 4)
    return { sessions, kind: 'serie', text: `${head} Hui fes una sèrie més (${ex.sets + 1}): més treball sol desencallar-lo.`, extraSet: true };
  return opts.variant
    ? { sessions, kind: 'variant', text: `${head} Prova ${opts.variant} durant 4–6 setmanes amb «⇄ Canviar».`, extraSet: false }
    : null;
}

/** La sèrie (de treball, per repeticions) s'ha quedat per davall del mínim del rang? */
export function belowMin(ex: Exercise, kind: SetKind | undefined, reps: string): boolean {
  if (ex.kind !== 'reps' || kind === 'warmup' || kind === 'drop') return false;
  const n = Number(reps.trim().replace(',', '.'));
  return Number.isFinite(n) && n > 0 && n < ex.repMin;
}
