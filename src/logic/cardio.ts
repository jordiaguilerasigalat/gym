// Cardio opcional: suau i on no lleve força a les peses (escalfament curt, després dels dies de tors, dies de descans).
import type { Muscle } from '@/data/plan';

const LEG_MUSCLES: Muscle[] = ['Quàdriceps', 'Isquiotibials i glutis'];

export const CARDIO_WARMUP = '🚴 Si vols: 5 min d’el·líptica o bici suau abans de l’escalfament. No més: cansaria les cames.';
export const CARDIO_AFTER = '🚴 Si tens temps: 10–15 min d’el·líptica o bici suau, a un ritme que pugues parlar.';
export const CARDIO_REST = '🚴 Si vols: 20–30 min d’el·líptica o bici suau (a un ritme que pugues parlar). Al genoll li va bé i no lleva recuperació.';

/** Dia de cames: no es proposa cardio després (les cames ja han treballat prou). */
export function isLegDay(exerciseIds: string[], muscleOf: (id: string) => Muscle | undefined): boolean {
  return exerciseIds.filter((id) => LEG_MUSCLES.includes(muscleOf(id) as Muscle)).length >= 2;
}
