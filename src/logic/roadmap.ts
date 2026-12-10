// «El teu camí»: blocs previstos per als pròxims mesos i què es pot esperar,
// ajustat a com estàs complint (si perds sessions, tot es desplaça i les previsions baixen).
import { BLOCK_META, blockKind, blockLength, type BlockKind } from './blocks';

export type RoadBlock = {
  block: number;
  kind: BlockKind;
  title: string;
  summary: string;
  weeks: number;
  start: Date;
  end: Date;
  current: boolean;
  done: boolean;
};

const DAY = 86_400_000;

/**
 * countedRatio: proporció de setmanes que compten (0–1). Si només en compta la meitat,
 * cada bloc dura el doble en el calendari.
 */
export function roadmap(block: number, week: number, today: Date, countedRatio: number, horizonWeeks = 52): RoadBlock[] {
  const pace = Math.max(0.35, Math.min(1, countedRatio));
  const out: RoadBlock[] = [];
  // Blocs ja fets (només el número)
  for (let b = 1; b < block; b++) {
    const k = blockKind(b);
    out.push({ block: b, kind: k, title: BLOCK_META[k].title, summary: BLOCK_META[k].summary, weeks: blockLength(b), start: today, end: today, current: false, done: true });
  }
  let cursor = today.getTime();
  let used = 0;
  for (let b = block; used < horizonWeeks; b++) {
    const k = blockKind(b);
    const len = blockLength(b);
    const left = b === block ? Math.max(1, len - week + 1) : len;
    const start = b === block ? new Date(today.getTime() - (week - 1) * 7 * DAY) : new Date(cursor);
    const end = new Date(cursor + (left / pace) * 7 * DAY);
    out.push({ block: b, kind: k, title: BLOCK_META[k].title, summary: BLOCK_META[k].summary, weeks: len, start, end, current: b === block, done: false });
    cursor = end.getTime();
    used += left / pace;
  }
  return out;
}

export type Milestone = {
  months: number;
  weight?: { min: number; max: number };
  waistCm?: { min: number; max: number };
  /** Força: multiplicador previst sobre l'actual (1,25 = +25 %) */
  strength: number;
};

/**
 * Previsions prudents per a algú que comença o porta pocs mesos:
 * força +20–30 % els 3 primers mesos, després més a poc a poc; en recomposició amb sobrepés lleu,
 * pèrdua de 0,25–0,5 kg/setmana els primers mesos i després estabilitzar-se.
 * `adherence` (0–1): sessions fetes / previstes en les últimes setmanes.
 */
export function milestones(weightKg: number | null, heightCm: number | null, adherence: number): Milestone[] {
  const a = Math.max(0.3, Math.min(1, adherence / 0.85));
  const bmi = weightKg && heightCm ? weightKg / (heightCm / 100) ** 2 : null;
  // Quant de greix té sentit perdre segons l'IMC (en recomposició no es busca baixar molt de pes)
  // Objectiu: quedar definit amb un pes semblant. El greix que perds el compensa en part el múscul
  // que guanyes, així que la bàscula baixa poc (sobretot si tornes a entrenar després d'un temps).
  const lossPerWeek = bmi == null ? 0.15 : bmi >= 28 ? 0.35 : bmi >= 26 ? 0.15 : bmi >= 24 ? 0.08 : 0;
  const plan = [
    { months: 3, weeks: 13, gain: 0.25, lossFactor: 1, waist: [3, 5] },
    { months: 6, weeks: 26, gain: 0.4, lossFactor: 0.65, waist: [5, 8] },
    { months: 12, weeks: 52, gain: 0.55, lossFactor: 0.4, waist: [6, 10] },
  ];
  return plan.map((p) => {
    const loss = lossPerWeek * p.weeks * p.lossFactor * a;
    return {
      months: p.months,
      weight: weightKg ? { min: round1(weightKg - loss * 1.25), max: round1(weightKg - loss * 0.6) } : undefined,
      waistCm: lossPerWeek > 0 ? { min: Math.round(p.waist[0] * a), max: Math.round(p.waist[1] * a) } : undefined,
      strength: 1 + p.gain * a,
    };
  });
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Pes saludable orientatiu (IMC 22–25) per a una altura. */
export function healthyRange(heightCm: number): { min: number; max: number } {
  const h = (heightCm / 100) ** 2;
  return { min: Math.round(22 * h), max: Math.round(25 * h) };
}
