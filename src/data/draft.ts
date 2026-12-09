import { parseNum } from '@/logic/format';
import type { DraftSet, SetLog } from './types';

/** Converteix una sèrie en curs (text) en sèrie guardada. */
export function draftToLog(st: DraftSet, split: boolean): SetLog {
  const weight = parseNum(st.weight) ?? 0;
  const left = parseNum(st.reps) ?? 0;
  const right = split ? parseNum(st.right ?? '') : null;
  const out: SetLog = { weight, reps: right != null ? Math.min(left, right) : left };
  if (right != null) {
    out.left = left;
    out.right = right;
  }
  if (st.kind) out.kind = st.kind;
  if (st.rir != null) out.rir = st.rir;
  return out;
}
