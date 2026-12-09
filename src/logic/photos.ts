/**
 * Fotos de progrés: es guarden només en este navegador (IndexedDB), mai s'envien enlloc.
 * Són massa grans per a la còpia de seguretat JSON: es poden descarregar una a una.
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
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
    .map((r) => ({ id: r.id, date: r.date, pose: r.pose, blob: r.blob, url: URL.createObjectURL(r.blob) }));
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
