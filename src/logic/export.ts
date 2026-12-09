import { Platform, Share } from 'react-native';

import { getExercise } from '@/data/plan';
import type { AppState } from '@/data/types';

/** Guarda un fitxer: en el navegador el descarrega; en el mòbil obri el menú de compartir. */
export async function saveTextFile(name: string, text: string, mime: string) {
  if (Platform.OS === 'web') {
    const doc = (globalThis as { document?: Document }).document;
    if (!doc) return;
    const blob = new Blob([text], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = doc.createElement('a');
    a.href = url;
    a.download = name;
    doc.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return;
  }
  await Share.share({ title: name, message: text });
}

type ShareNavigator = {
  canShare?: (d: { files: File[] }) => boolean;
  share?: (d: { files: File[]; title?: string }) => Promise<void>;
};

/**
 * Còpia de seguretat: en el mòbil obri el menú de compartir (per a guardar-la a Drive, enviar-la per correu…);
 * si no es pot, la descarrega. Retorna false si l'usuari cancel·la.
 */
export async function shareOrSaveFile(name: string, text: string, mime: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    const nav = (globalThis as { navigator?: ShareNavigator }).navigator;
    const touch = typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(pointer: coarse)').matches;
    if (touch && nav?.share && nav.canShare && typeof File !== 'undefined') {
      const file = new File([text], name, { type: mime });
      if (nav.canShare({ files: [file] })) {
        try {
          await nav.share({ files: [file], title: name });
          return true;
        } catch (e) {
          if ((e as { name?: string })?.name === 'AbortError') return false;
          // Si falla per un altre motiu, es descarrega
        }
      }
    }
  }
  await saveTextFile(name, text, mime);
  return true;
}

/** Text de la còpia de seguretat (sense la sessió en curs). */
export function backupJson(state: AppState): string {
  return JSON.stringify({ ...state, active: null }, null, 1);
}

const csvCell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
// Punt i coma + coma decimal: s'obri bé en Excel/Calc en valencià i castellà
const num = (n: number | undefined) => (n == null ? '' : String(n).replace('.', ','));
const toCsv = (rows: unknown[][]) => '﻿' + rows.map((r) => r.map(csvCell).join(';')).join('\n');

function workoutRows(state: AppState): unknown[][] {
  const rows: unknown[][] = [['data', 'dia', 'setmana', 'exercici', 'serie', 'tipus', 'pes_kg', 'reps_o_segons', 'rir', 'molestia']];
  const sorted = [...state.workouts].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  for (const w of sorted) {
    const date = w.finishedAt.slice(0, 10);
    for (const e of w.exercises) {
      const name = getExercise(e.exerciseId)?.name ?? e.exerciseId;
      e.sets.forEach((s, i) =>
        rows.push([date, w.dayKey, w.week, name, i + 1, KIND_LABEL[s.kind ?? ''] ?? '', num(s.weight), num(s.reps), num(s.rir), e.pain ? 'sí' : '']),
      );
    }
  }
  return rows;
}

const KIND_LABEL: Record<string, string> = { '': 'normal', warmup: 'escalfament', drop: 'descendent', failure: 'fallo' };

export function workoutsCsv(state: AppState): string {
  return toCsv(workoutRows(state));
}

/** Text separat per tabuladors: es pot enganxar directament en Google Sheets o Excel. */
export function workoutsTsv(state: AppState): string {
  return workoutRows(state)
    .map((r) => r.map((v) => (v == null ? '' : String(v).replace(/[\t\n]/g, ' '))).join('\t'))
    .join('\n');
}

/** Copia text al porta-retalls (només en el navegador). */
export async function copyText(text: string): Promise<boolean> {
  const clip = (globalThis as { navigator?: { clipboard?: { writeText: (t: string) => Promise<void> } } }).navigator?.clipboard;
  if (!clip) return false;
  try {
    await clip.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function bodyCsv(state: AppState): string {
  const rows: unknown[][] = [['data', 'pes_kg', 'cintura_cm', 'passos', 'son_h']];
  for (const b of state.body) rows.push([b.date, num(b.weight), num(b.waist), num(b.steps), num(b.sleep)]);
  return toCsv(rows);
}

/** Obri el selector de fitxers del navegador i retorna el text del fitxer triat. */
export function pickTextFileWeb(): Promise<string | null> {
  const doc = (globalThis as { document?: Document }).document;
  if (!doc) return Promise.resolve(null);
  return new Promise((resolve) => {
    const input = doc.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      file.text().then(resolve, () => resolve(null));
    };
    input.click();
  });
}
