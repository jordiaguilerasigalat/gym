import { DEFAULT_SETTINGS, EMPTY_STATE, STATE_VERSION, type AppState } from './types';

type Raw = Record<string, unknown> & { version?: unknown };

/**
 * Passos per a convertir dades antigues al format actual.
 * La clau és la versió d'origen: MIGRATIONS[1] converteix de la 1 a la 2.
 * Quan canvie el format, s'afig un pas nou i es puja STATE_VERSION.
 */
const MIGRATIONS: Record<number, (s: Raw) => Raw> = {
  // v2: notes per exercici, data de l'última còpia, número de bloc, mesures i ajustos nous.
  // Tots són camps nous amb valor per defecte, que posa normalizeState.
  1: (s) => ({ ...s, version: 2 }),
};

export type LoadResult = { state: AppState } | { error: 'invalid' | 'newer' };

/** Comprova, migra i completa unes dades (guardades o d'una còpia de seguretat). */
export function loadState(raw: unknown): LoadResult {
  if (!raw || typeof raw !== 'object') return { error: 'invalid' };
  let s = raw as Raw;
  if (typeof s.version !== 'number' || !Array.isArray(s.workouts)) return { error: 'invalid' };
  if (s.version > STATE_VERSION) return { error: 'newer' };
  while ((s.version as number) < STATE_VERSION) {
    const step = MIGRATIONS[s.version as number];
    if (!step) return { error: 'invalid' };
    s = step(s);
  }
  const p = s as unknown as Partial<AppState>;
  const settings = { ...DEFAULT_SETTINGS, ...p.settings };
  settings.alerts = { ...DEFAULT_SETTINGS.alerts, ...p.settings?.alerts };
  settings.reminders = { ...DEFAULT_SETTINGS.reminders, ...p.settings?.reminders };
  settings.plates = { ...DEFAULT_SETTINGS.plates, ...p.settings?.plates };
  return {
    state: {
      ...EMPTY_STATE,
      ...p,
      version: STATE_VERSION,
      settings,
      exerciseNotes: p.exerciseNotes ?? {},
      measures: p.measures ?? [],
      block: p.block ?? 1,
      activities: p.activities ?? [],
      activityTypes: p.activityTypes ?? [],
      activeActivity: p.activeActivity ?? null,
      // Dades guardades d'abans de les novetats: se'ls ensenyaran
      seenRelease: p.seenRelease ?? null,
    } as AppState,
  };
}
