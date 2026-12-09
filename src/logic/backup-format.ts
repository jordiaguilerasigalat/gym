// Format del fitxer de còpia de seguretat (sense dependències de React Native, per a poder-lo provar).
import type { AppState } from '@/data/types';
import type { PhotoBackup } from './photos';

/** Text de la còpia de seguretat (sense la sessió en curs). Les fotos hi van si se'n passen. */
export function backupJson(state: AppState, photos?: PhotoBackup[]): string {
  return JSON.stringify(photos?.length ? { ...state, active: null, photos } : { ...state, active: null }, null, photos?.length ? 0 : 1);
}

/** Separa les fotos d'una còpia de la resta de dades. */
export function splitBackup(raw: unknown): { data: unknown; photos: PhotoBackup[] } {
  if (!raw || typeof raw !== 'object' || !('photos' in raw)) return { data: raw, photos: [] };
  const { photos, ...data } = raw as { photos?: unknown };
  return { data, photos: Array.isArray(photos) ? (photos as PhotoBackup[]) : [] };
}
