import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { getDay, plannedSets, setActivePlan, type DayKey, type Exercise } from './plan';
import { DEFAULT_SETTINGS, EMPTY_STATE, type ActiveWorkout, type AppState, type BodyEntry, type Settings, type Workout } from './types';
import { localDateKey, weekOfBlock } from '@/logic/dates';
import { lastLog, suggestFor } from '@/logic/progression';
import { parseNum } from '@/logic/format';

const STORAGE_KEY = 'gym/state/v1';

type Store = {
  ready: boolean;
  state: AppState;
  startWorkout: (dayKey: DayKey, opts: { quick: boolean; deload: boolean }) => void;
  updateActive: (fn: (a: ActiveWorkout) => ActiveWorkout) => void;
  finishWorkout: () => Workout | null;
  discardActive: () => void;
  deleteWorkout: (id: string) => void;
  resetBlock: () => void;
  saveBody: (date: string, patch: Omit<BodyEntry, 'date'>) => void;
  setKcalTarget: (kcal: number) => void;
  markReview: (key: string) => void;
  replaceState: (next: AppState) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setDayExercises: (key: DayKey, list: Exercise[]) => void;
  resetPlan: () => void;
  addExerciseToActive: (ex: Exercise) => void;
};

/** Comprova i completa un estat importat (còpia de seguretat). */
export function normalizeState(raw: unknown): AppState | null {
  const parsed = raw as Partial<AppState> | null;
  if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.workouts)) return null;
  const st = { ...DEFAULT_SETTINGS, ...parsed.settings };
  st.alerts = { ...DEFAULT_SETTINGS.alerts, ...parsed.settings?.alerts };
  st.reminders = { ...DEFAULT_SETTINGS.reminders, ...parsed.settings?.reminders };
  return { ...EMPTY_STATE, ...parsed, settings: st } as AppState;
}

const StoreContext = createContext<Store | null>(null);

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  // El pla actiu (amb els canvis de l'editor) es fixa abans de pintar les pantalles
  setActivePlan(state.customDays, state.customExercises);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = normalizeState(JSON.parse(raw));
          if (parsed) setState(parsed);
        }
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
        setReady(true);
      });
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state]);

  const startWorkout = useCallback<Store['startWorkout']>((dayKey, opts) => {
    setState((s) => {
      const day = getDay(dayKey);
      if (!day) return s;
      const today = localDateKey(new Date());
      const startDate = s.startDate ?? today;
      const active: ActiveWorkout = {
        id: newId(),
        dayKey,
        week: weekOfBlock(startDate, today),
        startedAt: new Date().toISOString(),
        quick: opts.quick,
        deload: opts.deload,
        notes: '',
        exercises: day.exercises.map((ex) => {
          const n = plannedSets(ex, opts);
          const suggestion = suggestFor(ex, lastLog(s.workouts, ex.id));
          const weight = suggestion.weight != null ? String(suggestion.weight).replace('.', ',') : '';
          return {
            exerciseId: ex.id,
            pain: false,
            sets: Array.from({ length: n }, () => ({ weight, reps: '', done: false })),
          };
        }),
      };
      return { ...s, startDate, active };
    });
  }, []);

  const updateActive = useCallback<Store['updateActive']>((fn) => {
    setState((s) => (s.active ? { ...s, active: fn(s.active) } : s));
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
            durationSec: durationSec && durationSec > 0 ? durationSec : undefined,
            sets: done
              .map((st) => ({ weight: parseNum(st.weight) ?? 0, reps: parseNum(st.reps) ?? 0 }))
              .filter((st) => st.reps > 0),
          };
        })
        .filter((e) => e.sets.length > 0 || e.pain || e.skipped),
    };
    setState((s) => ({ ...s, active: null, workouts: [...s.workouts, workout] }));
    return workout;
  }, []);

  const discardActive = useCallback(() => setState((s) => ({ ...s, active: null })), []);

  const deleteWorkout = useCallback((id: string) => {
    setState((s) => ({ ...s, workouts: s.workouts.filter((w) => w.id !== id) }));
  }, []);

  const resetBlock = useCallback(() => {
    setState((s) => ({ ...s, startDate: localDateKey(new Date()) }));
  }, []);

  const saveBody = useCallback<Store['saveBody']>((date, patch) => {
    setState((s) => {
      const existing = s.body.find((b) => b.date === date) ?? { date };
      const merged: BodyEntry = { ...existing, ...patch };
      for (const k of ['weight', 'waist', 'steps', 'sleep'] as const) if (merged[k] == null) delete merged[k];
      const others = s.body.filter((b) => b.date !== date);
      const hasData = Object.keys(merged).length > 1;
      const body = hasData ? [...others, merged] : others;
      body.sort((a, b) => a.date.localeCompare(b.date));
      return { ...s, body };
    });
  }, []);

  const setKcalTarget = useCallback((kcal: number) => setState((s) => ({ ...s, kcalTarget: Math.round(kcal) })), []);

  const markReview = useCallback((key: string) => {
    setState((s) => (s.reviewsDone.includes(key) ? s : { ...s, reviewsDone: [...s.reviewsDone, key] }));
  }, []);

  const replaceState = useCallback((next: AppState) => setState(next), []);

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

  const resetPlan = useCallback(() => setState((s) => ({ ...s, customDays: null })), []);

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

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const value = useMemo<Store>(
    () => ({
      ready,
      state,
      startWorkout,
      updateActive,
      finishWorkout,
      discardActive,
      deleteWorkout,
      resetBlock,
      saveBody,
      setKcalTarget,
      markReview,
      replaceState,
      updateSettings,
      setDayExercises,
      resetPlan,
      addExerciseToActive,
    }),
    [ready, state, startWorkout, updateActive, finishWorkout, discardActive, deleteWorkout, resetBlock, saveBody, setKcalTarget, markReview, replaceState, updateSettings, setDayExercises, resetPlan, addExerciseToActive],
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
