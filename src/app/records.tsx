// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { ExerciseThumb } from '@/components/exercise-image';
import { Card, H2, Label, Screen, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { getExercise } from '@/data/plan';
import { useStore } from '@/data/store';
import { formatDate } from '@/logic/dates';
import { bestsByExercise, recordEvents } from '@/logic/records';

const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

/** Rècords personals: el millor de cada exercici, amb la data. */
export default function Records() {
  const c = useColors();
  const { state } = useStore();
  const [now] = useState(() => Date.now());
  const events = recordEvents(state.workouts, getExercise);
  const bests = bestsByExercise(state.workouts, events);
  const recent = [...events].reverse().slice(0, 8);

  if (!bests.length) {
    return (
      <Screen>
        <Card>
          <H2>Encara no hi ha rècords</H2>
          <Txt muted>Quan hages fet algun entrenament, ací veuràs el millor pes i les millors repeticions de cada exercici.</Txt>
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      {recent.length > 0 && (
        <Card>
          <H2>🏆 Últims rècords batuts</H2>
          {recent.map((e, i) => (
            <Txt key={`${e.exerciseId}-${e.date}-${i}`} style={{ fontSize: 14 }}>
              {formatDate(e.date)} · <Txt style={{ fontWeight: '700', fontSize: 14 }}>{getExercise(e.exerciseId)?.name ?? e.exerciseId}</Txt>: {e.text}
            </Txt>
          ))}
        </Card>
      )}

      <Label>El millor de cada exercici</Label>
      {bests.map((b) => {
        const ex = getExercise(b.exerciseId);
        const timed = ex?.kind === 'time';
        const isNew = now - new Date(b.lastRecord).getTime() < 7 * 86_400_000 && events.some((e) => e.exerciseId === b.exerciseId);
        return (
          <Pressable
            key={b.exerciseId}
            accessibilityRole="button"
            accessibilityLabel={`Veure el progrés de ${ex?.name ?? b.exerciseId}`}
            onPress={() => router.push({ pathname: '/progres/[exerciseId]', params: { exerciseId: b.exerciseId } })}
            style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
            <Card style={isNew ? { borderColor: c.success, borderWidth: 1.5 } : undefined}>
              <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                <ExerciseThumb id={b.exerciseId} size={44} />
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontWeight: '700' }} numberOfLines={2}>
                    {ex?.name ?? b.exerciseId}
                    {isNew ? '  🆕' : ''}
                  </Txt>
                  <Txt muted style={{ fontSize: 12 }}>
                    {b.sessions} {b.sessions === 1 ? 'sessió' : 'sessions'}
                  </Txt>
                </View>
                <Txt muted>›</Txt>
              </View>
              {!timed && b.heaviest && (
                <Txt style={{ fontSize: 14 }}>
                  Més pes: <Txt style={{ fontWeight: '700', fontSize: 14 }}>{fmt(b.heaviest.weight)} kg × {b.heaviest.reps}</Txt>
                  <Txt muted style={{ fontSize: 12 }}> · {formatDate(b.heaviest.date)}</Txt>
                </Txt>
              )}
              {!timed && b.bestE1rm && (
                <Txt style={{ fontSize: 14 }}>
                  1RM estimat: <Txt style={{ fontWeight: '700', fontSize: 14 }}>{fmt(b.bestE1rm.value)} kg</Txt>
                  <Txt muted style={{ fontSize: 12 }}> · {formatDate(b.bestE1rm.date)}</Txt>
                </Txt>
              )}
              {b.mostReps && (timed || !b.heaviest) && (
                <Txt style={{ fontSize: 14 }}>
                  Millor sèrie: <Txt style={{ fontWeight: '700', fontSize: 14 }}>{b.mostReps.reps} {timed ? 's' : 'reps'}</Txt>
                  <Txt muted style={{ fontSize: 12 }}> · {formatDate(b.mostReps.date)}</Txt>
                </Txt>
              )}
            </Card>
          </Pressable>
        );
      })}
      <Txt muted style={{ fontSize: 12 }}>
        El 1RM estimat és el pes que podries alçar una vegada, calculat amb les teues sèries (fórmula d’Epley). No cal provar-lo.
      </Txt>
    </Screen>
  );
}
