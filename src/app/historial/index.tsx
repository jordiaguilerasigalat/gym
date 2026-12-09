// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { Button, Card, H2, Row, Screen, Txt } from '@/components/ui';
import { useDayName, useStore } from '@/data/store';
import { formatDate, workoutDuration } from '@/logic/dates';
import { fmtNum } from '@/logic/format';
import { effectiveSets, volume } from '@/logic/progression';

export default function Historial() {
  const { state } = useStore();
  const dayName = useDayName();
  const workouts = [...state.workouts].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));

  if (workouts.length === 0) {
    return (
      <Screen>
        <Card>
          <H2>Encara no hi ha entrenaments</H2>
          <Txt muted>Quan acabes el primer, apareixerà ací amb totes les sèries.</Txt>
        </Card>
        <Button title="Tornar a l’inici" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen>
      {workouts.map((w) => {
        const sets = w.exercises.reduce((n, e) => n + effectiveSets(e.sets).length, 0);
        const vol = w.exercises.reduce((n, e) => n + volume(effectiveSets(e.sets)), 0);
        const pain = w.exercises.some((e) => e.pain);
        return (
          <Pressable
            key={w.id}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/historial/[id]', params: { id: w.id } })}>
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <H2>{dayName(w.dayKey)}</H2>
                <Txt muted style={{ fontSize: 13 }}>Setmana {w.week}</Txt>
              </Row>
              <Txt muted style={{ textTransform: 'capitalize' }}>{formatDate(w.finishedAt)}</Txt>
              <Txt style={{ fontSize: 14 }}>
                ⏱ {workoutDuration(w)} · {sets} sèries · {fmtNum(Math.round(vol))} kg de volum
                {pain ? ' · ⚠︎ molèstia' : ''}
              </Txt>
            </Card>
          </Pressable>
        );
      })}
    </Screen>
  );
}
