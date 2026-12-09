const WEEKDAYS = ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte'];
const MONTHS = ['gen.', 'febr.', 'març', 'abr.', 'maig', 'juny', 'jul.', 'ag.', 'set.', 'oct.', 'nov.', 'des.'];

/** AAAA-MM-DD en hora local. */
export function localDateKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function daysBetween(fromKeyStr: string, toKeyStr: string): number {
  const ms = fromKey(toKeyStr).getTime() - fromKey(fromKeyStr).getTime();
  return Math.round(ms / 86_400_000);
}

/** Setmana del bloc (1, 2, 3...) a partir de la data d'inici. */
export function weekOfBlock(startDate: string, today: string): number {
  return Math.max(1, Math.floor(daysBetween(startDate, today) / 7) + 1);
}

export function weekdayName(d: Date): string {
  return WEEKDAYS[d.getDay()];
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${weekdayName(d)} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function formatDuration(startIso: string, endIso: string): string {
  const min = Math.max(0, Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60_000));
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
}

/** Durada d'una sessió: el temps actiu (sense pauses) si n'hi ha, si no, inici → final. */
export function workoutDuration(w: { startedAt: string; finishedAt: string; activeSec?: number }): string {
  if (w.activeSec != null) {
    const min = Math.round(w.activeSec / 60);
    return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
  }
  return formatDuration(w.startedAt, w.finishedAt);
}

/**
 * Setmana del bloc comptant només les setmanes entrenades de veritat: una setmana amb menys
 * de la meitat de les sessions previstes no compta (el pla no avança si no l'has fet).
 * `finished`: dates (ISO) de les sessions fetes.
 */
export function effectiveBlockWeek(startDate: string, today: string, finished: string[], goal: number): { week: number; lost: number } {
  const elapsed = Math.max(0, Math.floor(daysBetween(startDate, today) / 7));
  const need = Math.max(1, Math.ceil(goal / 2));
  const perWeek = new Array<number>(elapsed).fill(0);
  for (const iso of finished) {
    const i = Math.floor(daysBetween(startDate, localDateKey(new Date(iso))) / 7);
    if (i >= 0 && i < elapsed) perWeek[i]++;
  }
  const counted = perWeek.filter((n) => n >= need).length;
  return { week: counted + 1, lost: elapsed - counted };
}
