/**
 * Fotos de progrés: es guarden només en este navegador (IndexedDB), mai s'envien enlloc.
 * Van dins de la còpia de seguretat (codificades en el JSON) perquè es puguen passar a un altre mòbil.
 */
export type Pose = 'front' | 'side' | 'back';
export const POSE_LABEL: Record<Pose, string> = { front: 'Davant', side: 'Perfil', back: 'Esquena' };

export type PhotoMeta = { id: string; date: string; pose: Pose };
type PhotoRow = PhotoMeta & { blob: Blob };

const DB = 'gym-fotos';
const STORE = 'photos';

type IDB = {
  open: (name: string, v: number) => IDBOpenDBRequest;
};

export function photosSupported(): boolean {
  return typeof (globalThis as { indexedDB?: IDB }).indexedDB !== 'undefined' && typeof document !== 'undefined';
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = (globalThis as unknown as { indexedDB: IDB }).indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const r = fn(t.objectStore(STORE));
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
        t.oncomplete = () => db.close();
      }),
  );
}

/** Redueix la foto a 1000 px de costat com a màxim (JPEG), perquè no ocupe massa. */
async function shrink(file: Blob): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((res) => canvas.toBlob((b) => res(b ?? file), 'image/jpeg', 0.82));
  } catch {
    return file;
  }
}

export async function addPhoto(file: Blob, pose: Pose, date: string): Promise<void> {
  const blob = await shrink(file);
  const id = `${date}-${pose}-${Date.now().toString(36)}`;
  await tx('readwrite', (s) => s.put({ id, date, pose, blob } satisfies PhotoRow));
}

export async function listPhotos(): Promise<(PhotoMeta & { url: string; blob: Blob })[]> {
  const rows = await tx<PhotoRow[]>('readonly', (s) => s.getAll() as IDBRequest<PhotoRow[]>);
  return rows
    // Les fotos dels exercicis propis van a part
    .filter((r) => !r.id.startsWith(EX_PREFIX))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
    .map((r) => ({ id: r.id, date: r.date, pose: r.pose, blob: r.blob, url: URL.createObjectURL(r.blob) }));
}

/** Data de l'última foto de progrés (null si no n'hi ha cap). */
export async function lastPhotoDate(): Promise<string | null> {
  const rows = await tx<PhotoRow[]>('readonly', (s) => s.getAll() as IDBRequest<PhotoRow[]>);
  return rows.filter((r) => !r.id.startsWith(EX_PREFIX)).reduce<string | null>((m, r) => (m == null || r.date > m ? r.date : m), null);
}

/** Postures que ja tenen foto en un dia. */
export async function posesOn(date: string): Promise<Pose[]> {
  const rows = await tx<PhotoRow[]>('readonly', (s) => s.getAll() as IDBRequest<PhotoRow[]>);
  return rows.filter((r) => !r.id.startsWith(EX_PREFIX) && r.date === date).map((r) => r.pose);
}

/** Esborra totes les fotos de progrés (no les dels exercicis propis). */
export async function deleteAllProgressPhotos(): Promise<void> {
  const rows = await tx<PhotoRow[]>('readonly', (s) => s.getAll() as IDBRequest<PhotoRow[]>);
  for (const r of rows) if (!r.id.startsWith(EX_PREFIX)) await deletePhoto(r.id);
}

export async function deletePhoto(id: string): Promise<void> {
  await tx('readwrite', (s) => s.delete(id));
}

/** Obri la càmera (o la galeria) i retorna la foto triada. */
export function pickPhoto(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.setAttribute('capture', 'environment');
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.click();
  });
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// ---------- Fotos dels exercicis propis ----------

const EX_PREFIX = 'ex-';
const listeners = new Set<() => void>();
const urlCache = new Map<string, string | null>();

/** Avisa quan canvia la foto d'algun exercici (per a refrescar miniatures). */
export function onExercisePhotoChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function setExercisePhoto(exerciseId: string, file: Blob): Promise<void> {
  const blob = await shrink(file);
  await tx('readwrite', (s) => s.put({ id: EX_PREFIX + exerciseId, date: '', pose: 'front', blob } satisfies PhotoRow));
  urlCache.delete(exerciseId);
  listeners.forEach((f) => f());
}

export async function deleteExercisePhoto(exerciseId: string): Promise<void> {
  await tx('readwrite', (s) => s.delete(EX_PREFIX + exerciseId));
  urlCache.delete(exerciseId);
  listeners.forEach((f) => f());
}

/** URL de la foto d'un exercici propi (null si no en té). */
export async function exercisePhotoUrl(exerciseId: string): Promise<string | null> {
  if (urlCache.has(exerciseId)) return urlCache.get(exerciseId)!;
  if (!photosSupported()) return null;
  const row = await tx<PhotoRow | undefined>('readonly', (s) => s.get(EX_PREFIX + exerciseId) as IDBRequest<PhotoRow | undefined>).catch(
    () => undefined,
  );
  const url = row ? URL.createObjectURL(row.blob) : null;
  urlCache.set(exerciseId, url);
  return url;
}

// ---------- Còpia de seguretat de les fotos ----------

export type PhotoBackup = { id: string; date: string; pose: Pose; data: string };

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

/** Totes les fotos (progrés i exercicis propis) en format de text per a la còpia. */
export async function exportPhotos(): Promise<PhotoBackup[]> {
  if (!photosSupported()) return [];
  const rows = await tx<PhotoRow[]>('readonly', (s) => s.getAll() as IDBRequest<PhotoRow[]>);
  return Promise.all(rows.map(async (r) => ({ id: r.id, date: r.date, pose: r.pose, data: await blobToDataUrl(r.blob) })));
}

/** Substitueix les fotos per les d'una còpia. */
export async function importPhotos(list: PhotoBackup[]): Promise<number> {
  if (!photosSupported()) return 0;
  await tx('readwrite', (s) => s.clear());
  let n = 0;
  for (const p of list) {
    if (!p || typeof p.id !== 'string' || typeof p.data !== 'string' || !p.data.startsWith('data:image/')) continue;
    const blob = await (await fetch(p.data)).blob();
    await tx('readwrite', (s) => s.put({ id: p.id, date: p.date ?? '', pose: p.pose ?? 'front', blob } satisfies PhotoRow));
    n++;
  }
  urlCache.clear();
  listeners.forEach((f) => f());
  return n;
}
