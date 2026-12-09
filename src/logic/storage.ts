import { Platform } from 'react-native';

type StorageManagerLike = {
  persist?: () => Promise<boolean>;
  persisted?: () => Promise<boolean>;
  estimate?: () => Promise<{ usage?: number; quota?: number }>;
};

const manager = (): StorageManagerLike | undefined =>
  Platform.OS === 'web' ? (globalThis as { navigator?: { storage?: StorageManagerLike } }).navigator?.storage : undefined;

/**
 * Demana al navegador que no esborre les dades encara que falte espai o no obris l'app en dies.
 * Retorna true si estan protegides, false si no, i null si el navegador no ho permet saber.
 */
export async function protectStorage(): Promise<boolean | null> {
  if (Platform.OS !== 'web') return true;
  const m = manager();
  if (!m?.persist) return null;
  try {
    if (m.persisted && (await m.persisted())) return true;
    return await m.persist();
  } catch {
    return null;
  }
}

/** Espai que ocupen les dades (bytes), si el navegador ho diu. */
export async function storageUsage(): Promise<number | null> {
  try {
    const e = await manager()?.estimate?.();
    return e?.usage ?? null;
  } catch {
    return null;
  }
}

/** L'app està oberta com a app instal·lada (pantalla d'inici) i no en una pestanya. */
export function isInstalled(): boolean {
  if (Platform.OS !== 'web') return true;
  const g = globalThis as { matchMedia?: (q: string) => { matches: boolean }; navigator?: { standalone?: boolean } };
  return !!(g.matchMedia?.('(display-mode: standalone)').matches || g.navigator?.standalone);
}

export const BACKUP_REMINDER_DAYS = 14;

/** Dies des de l'última còpia; null si no se n'ha fet mai. */
export function daysSinceBackup(lastBackupAt: string | null, now = Date.now()): number | null {
  if (!lastBackupAt) return null;
  return Math.floor((now - new Date(lastBackupAt).getTime()) / 86_400_000);
}
