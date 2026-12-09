// Quins músculs treballa cada exercici: el principal i els secundaris (per al mapa del cos).
import { muscleOf, MUSCLES, type Muscle } from '@/data/plan';
import { techniqueOf } from '@/data/technique';

const KEYWORDS: [RegExp, Muscle][] = [
  [/pit|pectoral/i, 'Pit'],
  [/esquena|dorsal|trapezi|romboide/i, 'Esquena'],
  [/espatl|deltoide|muscle/i, 'Espatles'],
  [/quàdriceps|quadriceps/i, 'Quàdriceps'],
  [/isquio|glut|femoral/i, 'Isquiotibials i glutis'],
  [/bíceps|biceps/i, 'Bíceps'],
  [/tríceps|triceps/i, 'Tríceps'],
  [/besson|panxell/i, 'Bessons'],
  [/abdom|core|oblic/i, 'Abdomen'],
];

/** Detecta els grups musculars que apareixen en un text («Pit (també tríceps i espatla)»). */
export function musclesInText(text: string): Muscle[] {
  return MUSCLES.filter((m) => KEYWORDS.some(([re, mm]) => mm === m && re.test(text)));
}

export function musclesFor(id: string): { primary?: Muscle; secondary: Muscle[] } {
  const primary = muscleOf(id);
  const text = techniqueOf(id)?.muscles ?? '';
  const secondary = musclesInText(text).filter((m) => m !== primary);
  return { primary, secondary };
}
