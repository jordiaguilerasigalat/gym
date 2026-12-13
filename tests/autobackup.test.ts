import vm from 'node:vm';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { appsScriptCode, autoBackupDue, isScriptUrl, sendAutoBackup } from '@/logic/autobackup';

/** Executa el codi del script de Google amb un Drive de mentida. */
function fakeDrive(secret: string) {
  const files: { name: string; content: string; trashed: boolean }[] = [];
  const folder = {
    getFilesByName: (n: string) => {
      const f = files.filter((x) => x.name === n && !x.trashed);
      return { hasNext: () => f.length > 0, next: () => ({ setContent: (c: string) => (f.shift()!.content = c) }) };
    },
    createFile: (name: string, content: string) => files.push({ name, content, trashed: false }),
    getFiles: () => {
      const f = files.filter((x) => !x.trashed).map((x) => ({ getName: () => x.name, setTrashed: () => (x.trashed = true) }));
      return { hasNext: () => f.length > 0, next: () => f.shift()! };
    },
  };
  let made = false;
  const ctx = {
    DriveApp: {
      getFoldersByName: () => ({ hasNext: () => made, next: () => folder }),
      createFolder: () => ((made = true), folder),
    },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: (t: string) => ({ setMimeType: () => JSON.parse(t) }),
    },
  };
  vm.runInNewContext(`${appsScriptCode(secret)}\nthis.doPost = doPost;`, ctx);
  const post = (body: object) => (ctx as unknown as { doPost: (e: object) => { ok: boolean; error?: string } }).doPost({ postData: { contents: JSON.stringify(body) } });
  return { files, post };
}

describe('còpia automàtica al Drive', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('el script guarda un fitxer per setmana, l’actualitza i en conserva 12', () => {
    const d = fakeDrive('s3cr3t');
    expect(d.post({ secret: 'mal', week: '2026-12-07', data: '{}' })).toEqual({ ok: false, error: 'secret' });
    expect(d.post({ secret: 's3cr3t', week: '2026-12-07', data: '{"a":1}' }).ok).toBe(true);
    d.post({ secret: 's3cr3t', week: '2026-12-07', data: '{"a":2}' });
    const live = () => d.files.filter((f) => !f.trashed);
    expect(live()).toEqual([{ name: 'gym-copia-2026-12-07.json', content: '{"a":2}', trashed: false }]);
    for (let i = 1; i <= 14; i++) d.post({ secret: 's3cr3t', week: `2027-${String(i).padStart(2, '0')}-01`, data: '{}' });
    expect(live().length).toBe(12);
    expect(live().some((f) => f.name.includes('2026-12-07'))).toBe(false);
  });

  it('envia la setmana i el secret, i interpreta la resposta', async () => {
    const fetchMock = vi.fn(async () => ({ json: async () => ({ ok: true }) }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await sendAutoBackup('https://script.google.com/macros/s/x/exec', 'k', '{}', new Date('2026-12-10T12:00:00'))).toEqual({ ok: true });
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body);
    expect(body).toEqual({ secret: 'k', week: '2026-12-07', data: '{}' });
    vi.stubGlobal('fetch', vi.fn(async () => ({ json: async () => ({ ok: false, error: 'secret' }) })));
    expect(await sendAutoBackup('https://script.google.com/x', 'k', '{}')).toEqual({ ok: false, error: 'secret' });
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    expect(await sendAutoBackup('https://script.google.com/x', 'k', '{}')).toEqual({ ok: false, error: 'xarxa' });
  });

  it('quan toca enviar-la', () => {
    const now = new Date('2026-12-10T12:00:00').getTime();
    expect(autoBackupDue(null, undefined, 0, now)).toBe(false);
    expect(autoBackupDue(null, undefined, 3, now)).toBe(true);
    expect(autoBackupDue('2026-12-10T10:00:00', 3, 3, now)).toBe(false);
    expect(autoBackupDue('2026-12-10T10:00:00', 3, 4, now)).toBe(true);
    expect(autoBackupDue('2026-12-01T10:00:00', 3, 3, now)).toBe(true);
    expect(isScriptUrl('https://script.google.com/macros/s/abc/exec')).toBe(true);
    expect(isScriptUrl('https://exemple.com')).toBe(false);
  });
});
