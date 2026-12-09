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
