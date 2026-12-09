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

const csvCell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
// Punt i coma + coma decimal: s'obri bé en Excel/Calc en valencià i castellà
const num = (n: number | undefined) => (n == null ? '' : String(n).replace('.', ','));
const toCsv = (rows: unknown[][]) => '﻿' + rows.map((r) => r.map(csvCell).join(';')).join('\n');

export function workoutsCsv(state: AppState): string {
  const rows: unknown[][] = [['data', 'dia', 'setmana', 'exercici', 'serie', 'pes_kg', 'reps_o_segons', 'molestia']];
  const sorted = [...state.workouts].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  for (const w of sorted) {
    const date = w.finishedAt.slice(0, 10);
    for (const e of w.exercises) {
      const name = getExercise(e.exerciseId)?.name ?? e.exerciseId;
      e.sets.forEach((s, i) => rows.push([date, w.dayKey, w.week, name, i + 1, num(s.weight), num(s.reps), e.pain ? 'sí' : '']));
    }
  }
  return toCsv(rows);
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
