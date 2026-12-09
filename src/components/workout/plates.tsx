import { Txt } from '@/components/ui';
import type { Exercise } from '@/data/plan';
import type { PlateSettings } from '@/data/types';
import { fmtNum, parseNum } from '@/logic/format';
import { platesFor } from '@/logic/plates';

/** «Per costat: 20 + 2,5» davall del pes, en exercicis amb barra. */
export function PlateHint({ ex, weight, cfg }: { ex: Exercise; weight: string; cfg: PlateSettings }) {
  if (ex.load !== 'barra') return null;
  const w = parseNum(weight);
  if (w == null) return null;
  if (w <= cfg.bar) return <Txt muted style={{ fontSize: 13, textAlign: 'center' }}>Barra sola ({fmtNum(cfg.bar)} kg)</Txt>;
  const r = platesFor(w, cfg);
  if (!r) return null;
  return (
    <Txt muted style={{ fontSize: 13, textAlign: 'center' }}>
      🏋️ Per costat: <Txt style={{ fontSize: 13, fontWeight: '700' }}>{r.perSide.map(fmtNum).join(' + ') || '—'}</Txt> (barra de{' '}
      {fmtNum(cfg.bar)} kg){r.missing > 0 ? ` · falten ${fmtNum(r.missing)} kg amb els teus discos` : ''}
    </Txt>
  );
}
