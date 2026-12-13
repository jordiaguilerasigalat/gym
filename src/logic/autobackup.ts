// Còpia automàtica a Google Drive per mitjà d'un script de Google (Apps Script) que crea l'usuari
// una sola vegada en el seu compte. L'app no té cap clau de Google: només coneix l'adreça del
// script i un codi secret que el script comprova.
import { mondayKey } from './stats';

/** Carpeta del Drive on es guarden les còpies. */
export const DRIVE_FOLDER = 'Gym còpies';
/** Setmanes de còpies que es conserven en el Drive. */
export const KEEP_WEEKS = 12;

/** Codi secret nou (perquè ningú més puga escriure en el teu Drive encara que sàpia l'adreça). */
export function newSecret(): string {
  const bytes = new Uint8Array(16);
  (globalThis.crypto ?? { getRandomValues: (a: Uint8Array) => a.map(() => Math.floor(Math.random() * 256)) }).getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Codi del script de Google que l'usuari copia i enganxa (amb el seu secret). */
export function appsScriptCode(secret: string): string {
  return `// Còpies de l'app Gym en el teu Google Drive
const SECRET = '${secret}';
const FOLDER = '${DRIVE_FOLDER}';
const KEEP = ${KEEP_WEEKS};

function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  if (body.secret !== SECRET) return answer({ ok: false, error: 'secret' });
  const found = DriveApp.getFoldersByName(FOLDER);
  const folder = found.hasNext() ? found.next() : DriveApp.createFolder(FOLDER);
  const name = 'gym-copia-' + body.week + '.json';
  const same = folder.getFilesByName(name);
  if (same.hasNext()) same.next().setContent(body.data);
  else folder.createFile(name, body.data, 'application/json');
  const files = [];
  const it = folder.getFiles();
  while (it.hasNext()) files.push(it.next());
  files.sort((a, b) => b.getName().localeCompare(a.getName()));
  files.slice(KEEP).forEach((f) => f.setTrashed(true));
  return answer({ ok: true, file: name });
}

function doGet() {
  return answer({ ok: true, ping: true });
}

function answer(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
`;
}

/** L'adreça té pinta de ser la d'un script de Google publicat com a aplicació web. */
export function isScriptUrl(url: string): boolean {
  return /^https:\/\/script\.google(usercontent)?\.com\/.+/.test(url.trim());
}

export type AutoBackupResult = { ok: true } | { ok: false; error: 'secret' | 'xarxa' | 'resposta' };

/** Envia la còpia (sense fotos) al script. Un fitxer per setmana: el de la setmana es va actualitzant. */
export async function sendAutoBackup(url: string, secret: string, data: string, now = new Date()): Promise<AutoBackupResult> {
  let res: Response;
  try {
    // text/plain: així el navegador no fa la consulta prèvia (CORS) que Google no contesta
    res = await fetch(url.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ secret, week: mondayKey(now), data }),
      redirect: 'follow',
    });
  } catch {
    return { ok: false, error: 'xarxa' };
  }
  try {
    const out = (await res.json()) as { ok?: boolean; error?: string };
    if (out.ok) return { ok: true };
    return { ok: false, error: out.error === 'secret' ? 'secret' : 'resposta' };
  } catch {
    return { ok: false, error: 'resposta' };
  }
}

/** Toca enviar una còpia? Després de cada entrenament nou, i almenys una vegada al dia si hi ha canvis. */
export function autoBackupDue(lastAt: string | null | undefined, lastCount: number | undefined, workouts: number, now = Date.now()): boolean {
  if (!lastAt) return workouts > 0;
  if ((lastCount ?? -1) !== workouts) return true;
  return now - new Date(lastAt).getTime() > 7 * 86_400_000;
}
