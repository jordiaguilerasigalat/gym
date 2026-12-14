'use no memo';
// Accions de l'entrenament en marxa: començar i marcar sèries, desfer, afegir-ne, superseries, esforç i pausa.
import { getExercise } from '@/data/plan';
import { LONG_EXTRA_REST } from '@/data/today';
import { useStore } from '@/data/store';
import type { ActiveWorkout, DraftExercise, DraftSet } from '@/data/types';
import { unlockAudio, vibrate } from '@/logic/alerts';
import { weightStep } from '@/logic/plates';
import { belowMin, lastLogs } from '@/logic/progression';
import { restAdjustForRir, restFor } from '@/logic/time';
import { dropWeight } from './now-card';
import { findCurrent, livePr, targetReps, workIndex, type Pos } from './session';

export function useSetActions() {
  const { state, updateActive } = useStore();
  // Les accions només es fan servir amb un entrenament en marxa
  const active = state.active as ActiveWorkout;
  const alerts = state.settings.alerts;

  const updateExercise = (idx: number, fn: (e: DraftExercise) => DraftExercise, undoable?: boolean) =>
    updateActive((a) => ({ ...a, exercises: a.exercises.map((e, i) => (i === idx ? fn(e) : e)) }), undoable);

  const label = (a: ActiveWorkout, pos: Pos | null) => {
    if (!pos) return undefined;
    const ex = getExercise(a.exercises[pos.ex].exerciseId);
    const set = a.exercises[pos.ex].sets[pos.set];
    return ex ? `${ex.name} · ${set?.kind === 'warmup' ? 'escalfament' : `sèrie ${workIndex(a.exercises[pos.ex].sets, pos.set) + 1}`}` : undefined;
  };

  const startSet = (exIdx: number, setIdx: number) => {
    unlockAudio();
    updateActive((a) => ({
      ...a,
      rest: null,
      rirAsk: null,
      pr: null,
      exDone: null,
      pausedAt: null,
      pausedMs: (a.pausedMs ?? 0) + (a.pausedAt ? Date.now() - a.pausedAt : 0),
      exercises: a.exercises.map((e, i) =>
        i === exIdx ? { ...e, sets: e.sets.map((s, j) => (j === setIdx ? { ...s, startedAt: Date.now() } : s)) } : e,
      ),
    }));
  };

  /** Marca una sèrie com a feta, arranca el descans, pregunta l'esforç i mira si és rècord. */
  const completeSet = (exIdx: number, setIdx: number) => {
    unlockAudio();
    const ex = getExercise(active.exercises[exIdx].exerciseId)!;
    const history = lastLogs(state.workouts, ex.id);
    const settings = state.settings;
    let prFound = false;
    updateActive((a) => {
      const t = Date.now();
      const exercises = a.exercises.map((e, i) => {
        if (i !== exIdx) return e;
        const src = e.sets[setIdx];
        let reps = src.reps.trim();
        // En exercicis per temps, el cronòmetre de la sèrie apunta els segons
        if (!reps && ex.kind === 'time' && src.startedAt) reps = String(Math.round((t - src.startedAt) / 1000));
        if (!reps) reps = targetReps(ex, history, e.sets, setIdx);
        const right = e.splitSides ? src.right?.trim() || reps : src.right;
        const sets = e.sets.map((s, j): DraftSet => {
          if (j === setIdx) {
            // Si no arribes al mínim del rang, és que has anat al límit: l'esforç s'apunta sol (0 en recambra)
            const rir = s.rir == null && belowMin(ex, s.kind, reps) ? 0 : s.rir;
            return { ...s, reps, right, rir, done: true, doneAt: t };
          }
          // Copia el pes (i les repeticions, si és el mateix tipus de sèrie) a les sèries següents que encara estan buides
          if (j > setIdx && !s.done && src.kind !== 'warmup') {
            let out = s;
            if (s.weight.trim() === '') out = { ...out, weight: src.weight };
            // (en els exercicis per temps no: els segons els apunta el cronòmetre)
            if (ex.kind !== 'time' && s.kind === src.kind && s.reps.trim() === '') out = { ...out, reps, right: e.splitSides ? right : s.right };
            return out;
          }
          return s;
        });
        return { ...e, sets, skipped: false };
      });
      // Si l'exercici triat a mà ja està acabat, es torna a l'ordre del pla
      const focusDone = a.focus != null && exercises[a.focus]?.sets.every((s) => s.done);
      const after = { ...a, exercises, focus: focusDone ? null : a.focus };
      const next = findCurrent(after);
      const done = exercises[exIdx].sets[setIdx];
      // Superserie: entre exercicis del mateix grup no hi ha descans (només en acabar la volta)
      const sameRound = next && next.ex > exIdx && exercises[next.ex].group && exercises[next.ex].group === exercises[exIdx].group;
      const restSec = restFor(ex, done.kind, settings.restScale) + (a.long && !ex.accessory && done.kind !== 'warmup' ? LONG_EXTRA_REST : 0);
      // La sèrie descendent es fa seguida, sense descans (només el temps de baixar el pes)
      const toDrop = !!next && next.ex === exIdx && exercises[exIdx].sets[next.set]?.kind === 'drop';
      const rest = next && !sameRound && !toDrop ? { endsAt: t + restSec * 1000, total: restSec, label: ex.name, next: label(after, next) } : null;
      const pr = livePr(after, exIdx, setIdx, state.workouts);
      prFound = !!pr;
      // Acaba d'acabar totes les sèries d'este exercici: avís abans de passar al següent
      const finished = exercises[exIdx].sets.every((s) => s.done);
      // L'esforç es pregunta (per defecte) només a l'última sèrie de l'exercici: és la que més diu i estalvia tocs
      const askRir =
        settings.askRir &&
        ex.kind === 'reps' &&
        done.kind !== 'warmup' &&
        done.kind !== 'failure' &&
        done.rir == null &&
        (settings.rirLast === false || finished);
      return { ...after, rest, rirAsk: askRir ? { ex: exIdx, set: setIdx } : null, pr: pr ? { text: pr } : null, exDone: finished ? { ex: exIdx } : null };
    }, true);
    if (prFound && alerts.vibrate) vibrate([80, 60, 80, 60, 200]);
  };

  const undoSet = (exIdx: number, setIdx: number) =>
    updateExercise(
      exIdx,
      (e) => ({
        ...e,
        sets: e.sets.map((s, j) => (j === setIdx ? { ...s, done: false, doneAt: undefined, startedAt: undefined, rir: undefined } : s)),
      }),
      true,
    );

  /** Una sèrie més de l'exercici acabat (amb el mateix pes o pujant), i es queda en ell. */
  const oneMore = (exIdx: number, weight: string) =>
    updateActive(
      (a) => ({
        ...a,
        exDone: null,
        focus: exIdx,
        exercises: a.exercises.map((e, i) => (i === exIdx ? { ...e, skipped: false, sets: [...e.sets, { weight, reps: '', done: false }] } : e)),
      }),
      true,
    );

  const repeatSet = (exIdx: number) =>
    updateExercise(
      exIdx,
      (e) => {
        const lastDone = [...e.sets].reverse().find((s) => s.done && s.kind !== 'warmup') ?? e.sets.at(-1);
        return { ...e, skipped: false, sets: [...e.sets, { weight: lastDone?.weight ?? '', reps: '', done: false }] };
      },
      true,
    );

  /** Afig una sèrie descendent (un 20 % menys de pes) després de la sèrie actual. */
  const addDrop = (exIdx: number, setIdx: number) => {
    const ex = getExercise(active.exercises[exIdx].exerciseId)!;
    updateExercise(
      exIdx,
      (e) => {
        const ref = e.sets[setIdx];
        const drop: DraftSet = { weight: dropWeight(ref.weight, weightStep(ex)), reps: '', done: false, kind: 'drop' };
        return { ...e, sets: [...e.sets.slice(0, setIdx + 1), drop, ...e.sets.slice(setIdx + 1)] };
      },
      true,
    );
  };

  /** Enllaça (o desenllaça) un exercici amb el següent en superserie. */
  const toggleLink = (idx: number) =>
    updateActive((a) => {
      const ex = a.exercises;
      const linked = !!ex[idx].group && ex[idx].group === ex[idx + 1]?.group;
      const list = ex.map((e) => ({ ...e }));
      if (linked) {
        // Es trenca la cadena per ací
        const g = list[idx].group;
        const prevLinked = idx > 0 && list[idx - 1].group === g;
        const nextLinked = list[idx + 2]?.group === g;
        if (!prevLinked) list[idx].group = null;
        if (!nextLinked) list[idx + 1].group = null;
        else for (let k = idx + 1; k < list.length && list[k].group === g; k++) list[k].group = g + "'";
      } else {
        const g = list[idx].group ?? list[idx + 1].group ?? nextGroupLetter(list);
        list[idx].group = g;
        list[idx + 1].group = g;
      }
      return { ...a, exercises: list };
    }, true);

  /** Tria quin exercici fer ara (o torna a l'ordre del pla amb null). */
  const chooseExercise = (idx: number | null) =>
    updateActive(
      (a) => ({
        ...a,
        focus: idx,
        exercises: idx == null ? a.exercises : a.exercises.map((e, i) => (i === idx ? { ...e, skipped: false } : e)),
      }),
      true,
    );

  const answerRir = (rir: number) =>
    updateActive((a) => {
      if (!a.rirAsk) return a;
      const { ex, set } = a.rirAsk;
      // Descans intel·ligent: si ha costat molt, uns segons més; si ha sigut fàcil (accessoris), uns menys
      const exDef = getExercise(a.exercises[ex].exerciseId);
      const extra = state.settings.smartRest && exDef && a.rest ? restAdjustForRir(exDef, rir) : 0;
      const rest =
        a.rest && extra
          ? { ...a.rest, endsAt: Math.max(Date.now() + 5000, a.rest.endsAt + extra * 1000), total: Math.max(15, a.rest.total + extra) }
          : a.rest;
      return {
        ...a,
        rest,
        rirAsk: null,
        exercises: a.exercises.map((e, i) => (i === ex ? { ...e, sets: e.sets.map((s, j) => (j === set ? { ...s, rir } : s)) } : e)),
      };
    });

  const togglePause = () => {
    unlockAudio();
    updateActive((a) =>
      a.pausedAt
        ? { ...a, pausedAt: null, pausedMs: (a.pausedMs ?? 0) + (Date.now() - a.pausedAt) }
        : { ...a, pausedAt: Date.now(), rest: null },
    );
  };

  return { updateExercise, label, startSet, completeSet, undoSet, oneMore, repeatSet, addDrop, toggleLink, chooseExercise, answerRir, togglePause };
}

function nextGroupLetter(list: DraftExercise[]): string {
  const used = new Set(list.map((e) => e.group).filter(Boolean));
  for (let i = 0; i < 26; i++) {
    const g = String.fromCharCode(65 + i);
    if (!used.has(g)) return g;
  }
  return 'Z';
}

