import { DEFAULT_PLACES } from './equipment';
import { ARMS_A, CHEST_B } from './plan';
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
  // v3: revisió del pla (camines 6–7 km cada dia). Només es canvien els valors que encara eren
  // els de fàbrica: proteïna 140 → 165 g i calories 2300 → 2400 (la caminada gasta 350–400 kcal).
  2: (s) => {
    const settings = { ...((s.settings as Record<string, unknown>) ?? {}) };
    if (settings.proteinTarget == null || settings.proteinTarget === 140) settings.proteinTarget = 165;
    return { ...s, version: 3, settings, kcalTarget: s.kcalTarget == null || s.kcalTarget === 2300 ? 2400 : s.kcalTarget };
  },
  // v4: «Casa» venia amb barra per defecte i no en tens: es lleva si el material no s'havia tocat.
  3: (s) => {
    const old = ['manuelles', 'barra', 'banc', 'eliptica'].join();
    const places = Array.isArray(s.places)
      ? (s.places as { id?: string; equipment?: string[] }[]).map((p) =>
          p.id === 'casa' && p.equipment?.join() === old ? { ...p, equipment: p.equipment.filter((e) => e !== 'barra') } : p,
        )
      : s.places;
    return { ...s, version: 4, places };
  },
  // v5: en el pla de 3 dies, els braços només tenien 2 sèries setmanals: s'afig curl martell i
  // extensió de tríceps al dia A si el tens personalitzat i encara no hi treballes braços.
  4: (s) => {
    const custom = s.customDays as Record<string, { id: string }[] | undefined> | null | undefined;
    const a = custom?.A;
    const split = (s.split as number | undefined) ?? 3;
    const arms = (id: string) => /triceps|frances|fons|^lib-curl|^curl-biceps/.test(id);
    if (split !== 3 || !custom || !Array.isArray(a) || a.some((e) => arms(e.id))) return { ...s, version: 5 };
    return { ...s, version: 5, customDays: { ...custom, A: [...a, ...ARMS_A] } };
  },
  // v6: més pit (8 → 10 sèries setmanals): press de banca 3 → 4 sèries el dia A i creuats 2 → 3 el
  // dia C, si encara tenen les sèries de fàbrica.
  5: (s) => {
    const custom = s.customDays as Record<string, { id: string; sets: number }[] | undefined> | null | undefined;
    if (!custom) return { ...s, version: 6 };
    const bump = (day: string, id: string, from: number) =>
      custom[day]?.map((e) => (e.id === id && e.sets === from ? { ...e, sets: from + 1 } : e));
    const A = bump('A', 'press-banca', 3);
    const C = bump('C', 'lib-creuats-politja', 2);
    return { ...s, version: 6, customDays: { ...custom, ...(A && { A }), ...(C && { C }) } };
  },
  // v7: prioritat al pit (10 → 13 sèries setmanals): press inclinat 3 → 4 sèries el dia B i
  // obertures (2 sèries) al final del dia B, si el tens personalitzat i encara no les fas.
  6: (s) => {
    const custom = s.customDays as Record<string, { id: string; sets: number }[] | undefined> | null | undefined;
    const b = custom?.B;
    const split = (s.split as number | undefined) ?? 3;
    if (split !== 3 || !custom || !Array.isArray(b)) return { ...s, version: 7 };
    const B = b.map((e) => (e.id === 'press-inclinat' && e.sets === 3 ? { ...e, sets: 4 } : e));
    if (!B.some((e) => /obertures|creuats/.test(e.id))) B.push(CHEST_B);
    return { ...s, version: 7, customDays: { ...custom, B } };
  },
  // v8: el pit es mesura amb el pes i la cintura (registre del dia), no en «Altres mesures».
  // Les mesures de pit que hi havia passen al registre del mateix dia.
  7: (s) => {
    const measures = Array.isArray(s.measures) ? (s.measures as { date: string; chest?: number }[]) : [];
    const body = Array.isArray(s.body) ? [...(s.body as { date: string; chest?: number }[])] : [];
    for (const m of measures) {
      if (m.chest == null) continue;
      const i = body.findIndex((b) => b.date === m.date);
      if (i < 0) body.push({ date: m.date, chest: m.chest });
      else if (body[i].chest == null) body[i] = { ...body[i], chest: m.chest };
    }
    body.sort((a, b) => a.date.localeCompare(b.date));
    const rest = measures
      .map(({ chest: _c, ...m }) => m)
      .filter((m) => Object.keys(m).length > 1);
    return { ...s, version: 8, body, measures: rest };
  },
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
      goals: p.goals ?? [],
      places: p.places?.length ? p.places : DEFAULT_PLACES,
      placeId: p.places?.some((x) => x.id === p.placeId) ? p.placeId! : (p.places?.[0]?.id ?? 'gym'),
      activeActivity: p.activeActivity ?? null,
      // Dades guardades d'abans de les novetats: se'ls ensenyaran
      seenRelease: p.seenRelease ?? null,
    } as AppState,
  };
}
