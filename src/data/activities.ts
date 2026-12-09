// Altres activitats fora de la sala de peses: córrer, bici, el·líptica... i les que afegisca l'usuari.

export type ActivityType = {
  id: string;
  name: string;
  emoji: string;
  /** Es pot apuntar la distància (km) */
  distance: boolean;
  /** Intensitat mitjana (MET) per a calcular calories aproximades */
  met: number;
};

export type Effort = 'suau' | 'moderat' | 'intens';
export const EFFORT_LABEL: Record<Effort, string> = { suau: 'Suau', moderat: 'Moderat', intens: 'Intens' };
const EFFORT_FACTOR: Record<Effort, number> = { suau: 0.8, moderat: 1, intens: 1.2 };

export type Activity = {
  id: string;
  /** AAAA-MM-DD */
  date: string;
  typeId: string;
  minutes: number;
  km?: number;
  effort?: Effort;
  notes?: string;
};

/** Activitat en marxa (cronòmetre). Amb `endedAt`, ja s'ha acabat i falta posar els km i guardar-la. */
export type ActiveActivity = { typeId: string; startedAt: number; pausedAt?: number | null; pausedMs?: number; endedAt?: number | null };

/** Temps en marxa (sense les pauses), en ms. */
export function activeElapsed(a: ActiveActivity, now: number): number {
  const end = a.endedAt ?? a.pausedAt ?? now;
  return Math.max(0, end - a.startedAt - (a.pausedMs ?? 0));
}

export const BUILTIN_TYPES: ActivityType[] = [
  { id: 'correr', name: 'Córrer', emoji: '🏃', distance: true, met: 9 },
  { id: 'bici', name: 'Bicicleta / ciclisme', emoji: '🚴', distance: true, met: 7.5 },
  { id: 'eliptica', name: 'El·líptica', emoji: '⭕', distance: true, met: 5 },
  { id: 'caminar', name: 'Caminar', emoji: '🚶', distance: true, met: 3.5 },
];

export const CUSTOM_EMOJIS = ['🏊', '🧘', '⚽', '🎾', '🏸', '🥾', '🚣', '🥊', '🏀', '⛰️', '💃', '⭐'];

export function allActivityTypes(custom: ActivityType[]): ActivityType[] {
  return [...BUILTIN_TYPES, ...custom];
}

export function activityType(custom: ActivityType[], id: string): ActivityType {
  return allActivityTypes(custom).find((t) => t.id === id) ?? { id, name: 'Activitat', emoji: '⭐', distance: false, met: 5 };
}

/** Calories aproximades: MET × pes (kg) × hores, segons l'esforç. */
export function activityKcal(a: Activity, t: ActivityType, weightKg: number | null): number | null {
  if (!weightKg || a.minutes <= 0) return null;
  return Math.round(t.met * EFFORT_FACTOR[a.effort ?? 'moderat'] * weightKg * (a.minutes / 60));
}

/** Ritme en min/km (córrer, caminar) o velocitat en km/h (bici). */
export function paceText(a: Activity, t: ActivityType): string | null {
  if (!a.km || a.km <= 0 || a.minutes <= 0) return null;
  if (t.id === 'bici') return `${(a.km / (a.minutes / 60)).toFixed(1).replace('.', ',')} km/h`;
  const perKm = a.minutes / a.km;
  const m = Math.floor(perKm);
  const s = Math.round((perKm - m) * 60);
  return `${m}:${String(s === 60 ? 0 : s).padStart(2, '0')} min/km`;
}

/** Totals d'un període (minuts, km, sessions) per tipus. */
export function activityTotals(list: Activity[]): { count: number; minutes: number; km: number } {
  return list.reduce((t, a) => ({ count: t.count + 1, minutes: t.minutes + a.minutes, km: t.km + (a.km ?? 0) }), { count: 0, minutes: 0, km: 0 });
}
