// Mesures de la setmana: un dia fix (diumenge per defecte) per a pes, cintura, pit i foto.
// Per a quedar definit amb el mateix pes, la cintura i les fotos diuen més que la bàscula.
import type { AppState, Settings } from '@/data/types';
import { addDays } from './body';

/** Dia de les mesures (0 = diumenge … 6 = dissabte), o null si no el vols. */
export function measureDayOf(s: Settings): number | null {
  return s.measureDay === undefined ? 0 : s.measureDay;
}

/** Què falta (true = falta). */
export type Checkin = { weight: boolean; waist: boolean; chest: boolean; photo: boolean };

const weekday = (key: string) => new Date(`${key}T12:00:00`).getDay();

/**
 * El dia de les mesures i l'endemà (per si se t'oblida), diu què falta.
 * Compta el que hages apuntat des del dia abans (dissabte, si és diumenge).
 * `lastPhoto`: data de l'última foto; undefined si no se sap (no es demana la foto).
 */
export function weeklyCheckin(state: AppState, today: string, lastPhoto: string | null | undefined): Checkin | null {
  const day = measureDayOf(state.settings);
  if (day == null || !state.startDate) return null;
  const wd = weekday(today);
  const start = wd === day ? today : wd === (day + 1) % 7 ? addDays(today, -1) : null;
  if (!start) return null;
  const from = addDays(start, -1);
  const since = state.body.filter((b) => b.date >= from && b.date <= today);
  const c: Checkin = {
    weight: !since.some((b) => b.weight != null),
    waist: !since.some((b) => b.waist != null),
    chest: !since.some((b) => b.chest != null),
    photo: lastPhoto !== undefined && (lastPhoto == null || lastPhoto < from),
  };
  return c.weight || c.waist || c.chest || c.photo ? c : null;
}

export function checkinText(c: Checkin): string {
  const parts = [c.weight && 'pes', c.waist && 'cintura', c.chest && 'pit', c.photo && 'foto (davant i perfil)'].filter(Boolean) as string[];
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} i ${parts.at(-1)}` : parts[0];
  return `📸 Mesures de la setmana: falta ${list}. Amb el mateix pes, la cintura, el pit i les fotos són els que diuen si perds greix i guanyes múscul.`;
}
