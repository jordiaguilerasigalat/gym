import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { getDay, plannedSets, type DayKey } from './plan';
import { EMPTY_STATE, type ActiveWorkout, type AppState, type Workout } from './types';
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
};

const StoreContext = createContext<Store | null>(null);

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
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
          const parsed = JSON.parse(raw) as AppState;
          if (parsed?.version === 1) setState({ ...EMPTY_STATE, ...parsed });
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
      exercises: a.exercises
        .map((e) => ({
          exerciseId: e.exerciseId,
          pain: e.pain || undefined,
          sets: e.sets
            .filter((st) => st.done)
            .map((st) => ({ weight: parseNum(st.weight) ?? 0, reps: parseNum(st.reps) ?? 0 }))
            .filter((st) => st.reps > 0),
        }))
        .filter((e) => e.sets.length > 0 || e.pain),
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

  const value = useMemo<Store>(
    () => ({ ready, state, startWorkout, updateActive, finishWorkout, discardActive, deleteWorkout, resetBlock }),
    [ready, state, startWorkout, updateActive, finishWorkout, discardActive, deleteWorkout, resetBlock],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore ha d’anar dins de StoreProvider');
  return ctx;
}
