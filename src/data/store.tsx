import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { getBaseDays, getDay, setActivePlan, setKneeCare, type DayKey, type Exercise } from './plan';
import { setCustomRest } from '@/logic/time';
import { splitCustomDays, splitDays, type SplitId } from './splits';
import { loadState } from './migrate';
import type { Place } from './equipment';
import { EMPTY_STATE, type ActiveWorkout, type AppState, type BodyEntry, type Goal, type MeasureEntry, type Settings, type Workout } from './types';
import { effectiveBlockWeek, localDateKey } from '@/logic/dates';
import { lastLog, suggestFor } from '@/logic/progression';
import { adjustForBlock, blockKind, nextBlockDays } from '@/logic/blocks';
import { protectStorage } from '@/logic/storage';
import type { ActiveActivity, Activity, ActivityType } from './activities';
import { draftToLog } from './draft';
import { planToday } from './today';

const fmtInput = (n: number) => String(n).replace('.', ',');

/** Lletra de superserie: exercicis seguits marcats amb `superset` comparteixen grup. */
function supersetGroup(list: Exercise[], i: number): string | null {
  const linkedPrev = i > 0 && list[i - 1].superset;
  if (!list[i].superset && !linkedPrev) return null;
  // El grup comença en el primer exercici de la cadena
  let start = i;
  while (start > 0 && list[start - 1].superset) start--;
  let n = 0;
  for (let k = 0; k < start; k++) if (list[k].superset && !(k > 0 && list[k - 1].superset)) n++;
  return String.fromCharCode(65 + n);
}



const STORAGE_KEY = 'gym/state/v1';

type Store = {
  ready: boolean;
  /** No s'han pogut guardar els últims canvis */
  saveError: boolean;
  /** No s'han pogut llegir les dades guardades (no se sobreescriuen) */
  loadError: boolean;
  /** El navegador ha promés no esborrar les dades (null = no se sap) */
  storageProtected: boolean | null;
  /** Mode prova: es pot fer de tot, però no es guarda res; en eixir tornen les dades d'abans */
  trial: boolean;
  startTrial: () => void;
  endTrial: () => void;
  markBackup: () => void;
  rateKnee: (workoutId: string, v: 0 | 1 | 2) => void;
  markAutoBackup: (ok: boolean, workouts: number, error?: string) => void;
  markReleaseSeen: (id: string) => void;
  state: AppState;
  startWorkout: (
    dayKey: DayKey,
    opts: { quick: boolean; deload: boolean; minutes?: number | null; long?: boolean; exercises?: Exercise[]; adapted?: string; extra?: string },
  ) => void;
  /** Dies que vas esta setmana (null = els habituals) */
  setWeekDays: (week: string, days: number | null) => void;
  /** `undoable`: es pot desfer amb undoActive (accions, no cada tecla) */
  updateActive: (fn: (a: ActiveWorkout) => ActiveWorkout, undoable?: boolean) => void;
  undoActive: () => void;
  canUndo: boolean;
  setExerciseNote: (exerciseId: string, note: string) => void;
  /** Passa al bloc següent: setmana 1 hui i pla ajustat (volum / força) */
  startNextBlock: () => void;
  finishWorkout: () => Workout | null;
  discardActive: () => void;
  deleteWorkout: (id: string) => void;
  resetBlock: () => void;
  /** Esborra l'historial (entrenaments, cos, activitats, revisions) i el bloc comença hui. Es queden el pla i els ajustos. */
  resetAll: () => void;
  /** Esborra només el pes, les mesures i els hàbits apuntats (els entrenaments es queden). */
  clearBody: () => void;
  saveBody: (date: string, patch: Omit<BodyEntry, 'date'>) => void;
  saveMeasures: (date: string, patch: Omit<MeasureEntry, 'date'>) => void;
  setKcalTarget: (kcal: number) => void;
  markReview: (key: string) => void;
  replaceState: (next: AppState) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setDayExercises: (key: DayKey, list: Exercise[]) => void;
  /** Canvia el pla pel recomanat per a 3, 4 o 5 dies (posa també els noms dels dies) */
  applySplit: (id: SplitId) => void;
  resetPlan: () => void;
  addExerciseToActive: (ex: Exercise) => void;
  /** Canvia un exercici de la sessió per un altre (només per a hui) */
  swapActiveExercise: (index: number, ex: Exercise) => void;
  /** Crea o modifica un exercici propi (també on aparega en el pla) */
  saveCustomExercise: (ex: Exercise) => void;
  deleteCustomExercise: (id: string) => void;
  saveActivity: (a: Activity) => void;
  deleteActivity: (id: string) => void;
  saveActivityType: (t: ActivityType) => void;
  deleteActivityType: (id: string) => void;
  setActiveActivity: (a: ActiveActivity | null) => void;
  saveGoal: (g: Goal) => void;
  deleteGoal: (id: string) => void;
  /** Lloc on entrenes hui */
  setPlace: (id: string) => void;
  savePlace: (p: Place) => void;
  deletePlace: (id: string) => void;
  /** En este lloc, fer `toId` en lloc de `fromId` (null = tornar al del pla) */
  setPlaceSwap: (placeId: string, fromId: string, toId: string | null) => void;
  /** Alternar variants d'un exercici en un lloc (null o menys de 2 = deixar d'alternar) */
  setPlaceAlternate: (placeId: string, fromId: string, ids: string[] | null) => void;
  /** Apunta un canvi «només hui» (o, amb dismiss, que no es torne a proposar fer-lo sempre) */
  noteSwap: (placeId: string, fromId: string, toId: string, dismiss?: boolean) => void;
};


const StoreContext = createContext<Store | null>(null);

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  // El pla actiu (amb els canvis de l'editor) es fixa abans de pintar les pantalles
  setKneeCare(state.settings.kneeCare);
  setActivePlan(state.customDays, state.customExercises, state.places.find((x) => x.id === state.placeId) ?? null, state.workouts);
  setCustomRest(state.settings.restMain, state.settings.restAcc);
  const [ready, setReady] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [storageProtected, setProtected] = useState<boolean | null>(null);
  const loaded = useRef(false);
  // Dades reals mentre dura el mode prova (null = no estem en prova)
  const trialSnap = useRef<AppState | null>(null);
  const [trial, setTrial] = useState(false);
  // Estats anteriors de la sessió en curs, per a «Desfer»
  const undoStack = useRef<ActiveWorkout[]>([]);
  const [undoCount, setUndoCount] = useState(0);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    protectStorage().then(setProtected);
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) {
          loaded.current = true;
          return;
        }
        const res = loadState(JSON.parse(raw));
        if ('state' in res) {
          setState(res.state);
          loaded.current = true;
        } else {
          // Dades que no s'entenen: no les sobreescrivim, per si es poden recuperar
          setLoadError(true);
        }
      })
      .catch(() => setLoadError(true))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!loaded.current || trialSnap.current) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).then(
      () => setSaveError(false),
      () => setSaveError(true),
    );
  }, [state]);

  const startTrial = useCallback(() => {
    if (trialSnap.current) return;
    trialSnap.current = stateRef.current;
    undoStack.current = [];
    setUndoCount(0);
    setTrial(true);
  }, []);

  const endTrial = useCallback(() => {
    const snap = trialSnap.current;
    trialSnap.current = null;
    undoStack.current = [];
    setUndoCount(0);
    setTrial(false);
    if (snap) setState(snap);
  }, []);

  const startWorkout = useCallback<Store['startWorkout']>((dayKey, opts) => {
    setState((s) => {
      const day = getDay(dayKey);
      if (!day) return s;
      const list = opts.exercises ?? day.exercises;
      const today = localDateKey(new Date());
      const startDate = s.startDate ?? today;
      const active: ActiveWorkout = {
        id: newId(),
        dayKey,
        week: effectiveBlockWeek(startDate, today, s.workouts.map((w) => w.finishedAt), Math.max(1, s.settings.trainingWeekdays.length)).week,
        startedAt: new Date().toISOString(),
        quick: opts.quick || opts.minutes != null,
        deload: opts.deload,
        notes: '',
        minutes: opts.minutes ?? null,
        long: opts.long || undefined,
        adapted: opts.adapted ?? null,
        extra: opts.extra ?? null,
        exercises: planToday(list, opts, s).map(({ ex, sets: n, warmups: warm, weight, dropped }, i) => ({
            exerciseId: ex.id,
            pain: false,
            // Els exercicis que no caben es deixen saltats, però es poden fer igualment
            skipped: dropped ? true : undefined,
            group: supersetGroup(list, i),
            sets: [
              ...warm.map((w) => ({ weight: fmtInput(w.weight), reps: String(w.reps), done: false, kind: 'warmup' as const })),
              ...Array.from({ length: n }, () => ({ weight, reps: '', done: false })),
            ],
          })),
      };
      return { ...s, startDate, active };
    });
    undoStack.current = [];
    setUndoCount(0);
  }, []);

  const updateActive = useCallback<Store['updateActive']>((fn, undoable) => {
    if (undoable && stateRef.current.active) {
      undoStack.current = [...undoStack.current.slice(-19), stateRef.current.active];
      setUndoCount(undoStack.current.length);
    }
    setState((s) => (s.active ? { ...s, active: fn(s.active) } : s));
  }, []);

  const undoActive = useCallback(() => {
    const prev = undoStack.current.pop();
    setUndoCount(undoStack.current.length);
    // Es manté el cronòmetre de pauses actual; la resta torna a com estava
    if (prev) setState((s) => (s.active ? { ...s, active: { ...prev, rest: null, rirAsk: null, pr: null } } : s));
  }, []);

  const startNextBlock = useCallback(() => {
    setState((s) => {
      const block = (s.block ?? 1) + 1;
      return { ...s, block, startDate: localDateKey(new Date()), customDays: nextBlockDays(getBaseDays(), block) };
    });
  }, []);

  const setExerciseNote = useCallback((exerciseId: string, note: string) => {
    setState((s) => {
      const exerciseNotes = { ...s.exerciseNotes };
      if (note.trim()) exerciseNotes[exerciseId] = note;
      else delete exerciseNotes[exerciseId];
      return { ...s, exerciseNotes };
    });
  }, []);

  const finishWorkout = useCallback<Store['finishWorkout']>(() => {
    const a = stateRef.current.active;
    if (!a) return null;
    const workout: Workout = {
      id: a.id,
      dayKey: a.dayKey,
      week: a.week,
      startedAt: a.startedAt,
      finishedAt: new Date().toISOString(),
      quick: a.quick,
      deload: a.deload,
      notes: a.notes.trim() || undefined,
      activeSec: activeSeconds(a, Date.now()),
      extra: a.extra || undefined,
      adapted: a.adapted || undefined,
      long: a.long || undefined,
      exercises: a.exercises
        .map((e) => {
          const done = e.sets.filter((st) => st.done);
          const starts = done.map((st) => st.startedAt ?? st.doneAt ?? 0).filter((t) => t > 0);
          const ends = done.map((st) => st.doneAt ?? 0).filter((t) => t > 0);
          const durationSec =
            starts.length && ends.length ? Math.round((Math.max(...ends) - Math.min(...starts)) / 1000) : undefined;
          return {
            exerciseId: e.exerciseId,
            pain: e.pain || undefined,
            skipped: e.skipped && done.length === 0 ? true : undefined,
            group: e.group ?? undefined,
            durationSec: durationSec && durationSec > 0 ? durationSec : undefined,
            sets: done.map((st) => draftToLog(st, !!e.splitSides)).filter((st) => st.reps > 0),
          };
        })
        .filter((e) => e.sets.length > 0 || e.pain || e.skipped),
    };
    setState((s) => ({ ...s, active: null, workouts: [...s.workouts, workout] }));
    undoStack.current = [];
    setUndoCount(0);
    return workout;
  }, []);

  const discardActive = useCallback(() => setState((s) => ({ ...s, active: null })), []);

  const rateKnee = useCallback((workoutId: string, v: 0 | 1 | 2) => {
    setState((s) => ({ ...s, workouts: s.workouts.map((w) => (w.id === workoutId ? { ...w, knee: v } : w)) }));
  }, []);

  const deleteWorkout = useCallback((id: string) => {
    setState((s) => ({ ...s, workouts: s.workouts.filter((w) => w.id !== id) }));
  }, []);

  const resetBlock = useCallback(() => {
    setState((s) => ({ ...s, startDate: localDateKey(new Date()) }));
  }, []);

  const clearBody = useCallback(() => {
    setState((s) => ({ ...s, body: [], measures: [] }));
  }, []);

  const resetAll = useCallback(() => {
    setState((s) => ({
      ...s,
      startDate: localDateKey(new Date()),
      block: 1,
      workouts: [],
      active: null,
      body: [],
      measures: [],
      activities: [],
      activeActivity: null,
      goals: [],
      reviewsDone: [],
      weekOverride: null,
      weekGoals: {},
      swapLog: {},
      autoBackup: s.autoBackup ? { at: null, workouts: 0, error: null } : s.autoBackup,
    }));
    undoStack.current = [];
    setUndoCount(0);
  }, []);

  const saveBody = useCallback<Store['saveBody']>((date, patch) => {
    setState((s) => {
      const existing = s.body.find((b) => b.date === date) ?? { date };
      const merged: BodyEntry = { ...existing, ...patch };
      for (const k of ['weight', 'waist', 'chest', 'steps', 'sleep', 'protein'] as const) if (merged[k] == null) delete merged[k];
      const others = s.body.filter((b) => b.date !== date);
      const hasData = Object.keys(merged).length > 1;
      const body = hasData ? [...others, merged] : others;
      body.sort((a, b) => a.date.localeCompare(b.date));
      return { ...s, body };
    });
  }, []);

  const saveMeasures = useCallback<Store['saveMeasures']>((date, patch) => {
    setState((s) => {
      const merged: MeasureEntry = { date, ...patch };
      for (const k of ['chest', 'arm', 'hip', 'thigh'] as const) if (merged[k] == null) delete merged[k];
      const others = s.measures.filter((m) => m.date !== date);
      const measures = Object.keys(merged).length > 1 ? [...others, merged] : others;
      measures.sort((a, b) => a.date.localeCompare(b.date));
      return { ...s, measures };
    });
  }, []);

  const setKcalTarget = useCallback((kcal: number) => setState((s) => ({ ...s, kcalTarget: Math.round(kcal) })), []);

  const markReview = useCallback((key: string) => {
    setState((s) => (s.reviewsDone.includes(key) ? s : { ...s, reviewsDone: [...s.reviewsDone, key] }));
  }, []);

  const replaceState = useCallback((next: AppState) => {
    // Restaurar una còpia sí que pot sobreescriure dades il·legibles
    loaded.current = true;
    setLoadError(false);
    setState(next);
  }, []);

  const markReleaseSeen = useCallback((id: string) => setState((s) => ({ ...s, seenRelease: id })), []);

  const markBackup = useCallback(() => setState((s) => ({ ...s, lastBackupAt: new Date().toISOString() })), []);
  const markAutoBackup = useCallback((ok: boolean, workouts: number, error?: string) => {
    const at = new Date().toISOString();
    setState((s) =>
      ok
        ? { ...s, lastBackupAt: at, autoBackup: { at, workouts, error: null } }
        : { ...s, autoBackup: { at: s.autoBackup?.at ?? null, workouts: s.autoBackup?.workouts ?? -1, error: error ?? 'error' } },
    );
  }, []);

  const archive = (s: AppState, list: Exercise[]) => {
    const custom = list.filter((e) => e.id.startsWith('custom-') && !s.customExercises.some((c) => c.id === e.id));
    return custom.length ? [...s.customExercises, ...custom] : s.customExercises;
  };

  const setDayExercises = useCallback((key: DayKey, list: Exercise[]) => {
    setState((s) => ({
      ...s,
      customDays: { ...(s.customDays ?? {}), [key]: list },
      customExercises: archive(s, list).map((c) => list.find((e) => e.id === c.id) ?? c),
    }));
  }, []);

  const saveCustomExercise = useCallback((ex: Exercise) => {
    setState((s) => {
      const exists = s.customExercises.some((c) => c.id === ex.id);
      const customExercises = exists ? s.customExercises.map((c) => (c.id === ex.id ? ex : c)) : [...s.customExercises, ex];
      // Si ja està en el pla, s'actualitzen el nom, el múscul, el material i la tècnica (no les sèries)
      const customDays = s.customDays
        ? Object.fromEntries(
            Object.entries(s.customDays).map(([k, list]) => [
              k,
              list?.map((e) => (e.id === ex.id ? { ...e, name: ex.name, muscle: ex.muscle, load: ex.load, kind: ex.kind, cue: ex.cue } : e)),
            ]),
          )
        : s.customDays;
      return { ...s, customExercises, customDays };
    });
  }, []);

  const deleteCustomExercise = useCallback((id: string) => {
    setState((s) => ({ ...s, customExercises: s.customExercises.filter((c) => c.id !== id) }));
  }, []);

  const saveActivity = useCallback((a: Activity) => {
    setState((s) => {
      const exists = s.activities.some((x) => x.id === a.id);
      const activities = exists ? s.activities.map((x) => (x.id === a.id ? a : x)) : [...s.activities, a];
      return { ...s, activities: activities.sort((x, y) => x.date.localeCompare(y.date)) };
    });
  }, []);
  const deleteActivity = useCallback((id: string) => setState((s) => ({ ...s, activities: s.activities.filter((x) => x.id !== id) })), []);
  const saveActivityType = useCallback((t: ActivityType) => {
    setState((s) => ({
      ...s,
      activityTypes: s.activityTypes.some((x) => x.id === t.id) ? s.activityTypes.map((x) => (x.id === t.id ? t : x)) : [...s.activityTypes, t],
    }));
  }, []);
  const deleteActivityType = useCallback(
    (id: string) => setState((s) => ({ ...s, activityTypes: s.activityTypes.filter((x) => x.id !== id) })),
    [],
  );
  const setActiveActivity = useCallback((a: ActiveActivity | null) => setState((s) => ({ ...s, activeActivity: a })), []);
  const saveGoal = useCallback(
    (g: Goal) => setState((s) => ({ ...s, goals: s.goals.some((x) => x.id === g.id) ? s.goals.map((x) => (x.id === g.id ? g : x)) : [...s.goals, g] })),
    [],
  );
  const setPlace = useCallback((id: string) => setState((s) => ({ ...s, placeId: id })), []);
  const savePlace = useCallback(
    (p: Place) => setState((s) => ({ ...s, places: s.places.some((x) => x.id === p.id) ? s.places.map((x) => (x.id === p.id ? p : x)) : [...s.places, p] })),
    [],
  );
  const deletePlace = useCallback(
    (id: string) =>
      setState((s) => {
        const places = s.places.filter((x) => x.id !== id);
        if (!places.length) return s;
        return { ...s, places, placeId: s.placeId === id ? places[0].id : s.placeId };
      }),
    [],
  );
  const setPlaceSwap = useCallback(
    (placeId: string, fromId: string, toId: string | null) =>
      setState((s) => ({
        ...s,
        places: s.places.map((p) => {
          if (p.id !== placeId) return p;
          const swaps = { ...p.swaps };
          if (toId && toId !== fromId) swaps[fromId] = toId;
          else delete swaps[fromId];
          const alternate = { ...p.alternate };
          delete alternate[fromId];
          return { ...p, swaps, alternate };
        }),
      })),
    [],
  );
  const noteSwap = useCallback((placeId: string, fromId: string, toId: string, dismiss?: boolean) => {
    const key = `${placeId}|${fromId}>${toId}`;
    setState((s) => {
      const prev = s.swapLog?.[key] ?? 0;
      if (prev < 0 && !dismiss) return s;
      return { ...s, swapLog: { ...s.swapLog, [key]: dismiss ? -1 : prev + 1 } };
    });
  }, []);

  const setPlaceAlternate = useCallback(
    (placeId: string, fromId: string, ids: string[] | null) =>
      setState((s) => ({
        ...s,
        places: s.places.map((p) => {
          if (p.id !== placeId) return p;
          const alternate = { ...p.alternate };
          const swaps = { ...p.swaps };
          if (ids && ids.length >= 2) {
            alternate[fromId] = ids;
            delete swaps[fromId];
          } else delete alternate[fromId];
          return { ...p, swaps, alternate };
        }),
      })),
    [],
  );
  const deleteGoal = useCallback((id: string) => setState((s) => ({ ...s, goals: s.goals.filter((x) => x.id !== id) })), []);

  const setWeekDays = useCallback((week: string, days: number | null) => {
    setState((s) => {
      const weekGoals = { ...s.weekGoals };
      if (days == null) delete weekGoals[week];
      else weekGoals[week] = days;
      return { ...s, weekOverride: days == null ? null : { week, days }, weekGoals };
    });
  }, []);

  const applySplit = useCallback((id: SplitId) => {
    setState((s) => {
      const days = splitDays(id);
      const custom = splitCustomDays(id);
      // Es respecta el bloc actual (volum / força) en els exercicis nous
      const kind = blockKind(s.block ?? 1);
      const customDays = custom
        ? Object.fromEntries(Object.entries(custom).map(([k, list]) => [k, list!.map((e) => adjustForBlock(e, kind))]))
        : s.block > 1
          ? nextBlockDays(splitDays(3).map((d) => ({ key: d.key, name: d.name, exercises: d.exercises })), s.block)
          : null;
      const dayNames = id === 3 ? {} : Object.fromEntries(days.map((d) => [d.key, d.name]));
      return { ...s, split: id, customDays, settings: { ...s.settings, dayNames } };
    });
  }, []);

  // Torna al pla recomanat dels dies que tens triats (sense els canvis de l'editor)
  const resetPlan = useCallback(() => setState((s) => ({ ...s, customDays: splitCustomDays((s.split ?? 3) as SplitId) })), []);

  const addExerciseToActive = useCallback((ex: Exercise) => {
    setState((s) => {
      if (!s.active) return s;
      const suggestion = suggestFor(ex, lastLog(s.workouts, ex.id));
      const weight = suggestion.weight != null ? String(suggestion.weight).replace('.', ',') : '';
      return {
        ...s,
        customExercises: archive(s, [ex]),
        active: {
          ...s.active,
          exercises: [
            ...s.active.exercises,
            { exerciseId: ex.id, pain: false, sets: Array.from({ length: ex.sets }, () => ({ weight, reps: '', done: false })) },
          ],
        },
      };
    });
  }, []);

  const swapActiveExercise = useCallback((index: number, ex: Exercise) => {
    if (stateRef.current.active) {
      undoStack.current = [...undoStack.current.slice(-19), stateRef.current.active];
      setUndoCount(undoStack.current.length);
    }
    setState((s) => {
      if (!s.active) return s;
      const suggestion = suggestFor(ex, lastLog(s.workouts, ex.id));
      const weight = suggestion.weight != null ? fmtInput(suggestion.weight) : '';
      const exercises = s.active.exercises.map((d, i) => {
        if (i !== index) return d;
        // Es conserven les sèries fetes? No: l'exercici nou comença de zero amb les mateixes sèries pendents
        const pending = d.sets.filter((st) => !st.done && st.kind !== 'warmup').length || ex.sets;
        return {
          exerciseId: ex.id,
          pain: false,
          group: d.group,
          sets: Array.from({ length: pending }, () => ({ weight, reps: '', done: false })),
        };
      });
      return { ...s, customExercises: archive(s, [ex]), active: { ...s.active, exercises } };
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const value = useMemo<Store>(
    () => ({
      ready,
      saveError,
      loadError,
      storageProtected,
      markBackup,
      rateKnee,
      markAutoBackup,
      markReleaseSeen,
      undoActive,
      canUndo: undoCount > 0,
      setExerciseNote,
      startNextBlock,
      state,
      startWorkout,
      updateActive,
      finishWorkout,
      discardActive,
      deleteWorkout,
      resetBlock,
      resetAll,
      clearBody,
      saveBody,
      saveMeasures,
      setKcalTarget,
      markReview,
      replaceState,
      updateSettings,
      setDayExercises,
      applySplit,
      setWeekDays,
      resetPlan,
      addExerciseToActive,
      swapActiveExercise,
      saveCustomExercise,
      deleteCustomExercise,
      saveActivity,
      deleteActivity,
      saveActivityType,
      deleteActivityType,
      setActiveActivity,
      saveGoal,
      deleteGoal,
      setPlace,
      savePlace,
      deletePlace,
      setPlaceSwap,
      setPlaceAlternate,
      noteSwap,
      trial,
      startTrial,
      endTrial,
    }),
    [ready, saveError, loadError, storageProtected, markBackup, rateKnee, markAutoBackup, markReleaseSeen, undoActive, undoCount, setExerciseNote, startNextBlock, state, startWorkout, updateActive, finishWorkout, discardActive, deleteWorkout, resetBlock, resetAll, clearBody, saveBody, saveMeasures, setKcalTarget, markReview, replaceState, updateSettings, setDayExercises, applySplit, setWeekDays, resetPlan, addExerciseToActive, swapActiveExercise, saveCustomExercise, deleteCustomExercise, saveActivity, deleteActivity, saveActivityType, deleteActivityType, setActiveActivity, saveGoal, deleteGoal, setPlace, savePlace, deletePlace, setPlaceSwap, setPlaceAlternate, noteSwap, trial, startTrial, endTrial],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore ha d’anar dins de StoreProvider');
  return ctx;
}

/** Nom que es mostra per a cada dia (el personalitzat o el per defecte). */
export function useDayName(): (key: DayKey) => string {
  const { state } = useStore();
  return (key) => state.settings.dayNames[key]?.trim() || getDay(key)?.name || `Dia ${key}`;
}

/** Segons actius d'una sessió (descomptant pauses). */
export function activeSeconds(a: ActiveWorkout, now: number): number {
  const start = new Date(a.startedAt).getTime();
  const pausedNow = a.pausedAt ? now - a.pausedAt : 0;
  return Math.max(0, Math.round((now - start - (a.pausedMs ?? 0) - pausedNow) / 1000));
}
