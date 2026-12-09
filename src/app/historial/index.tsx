// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { Button, Card, H2, Row, Screen, Txt } from '@/components/ui';
import { activityType, paceText } from '@/data/activities';
import { useDayName, useStore } from '@/data/store';
import { formatDate, workoutDuration } from '@/logic/dates';
import { fmtNum } from '@/logic/format';
import { effectiveSets, volume } from '@/logic/progression';

export default function Historial() {
  const { state } = useStore();
  const dayName = useDayName();
  const workouts = [...state.workouts].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));

  // Les altres activitats (caminades, bici...) també apareixen, entre els entrenaments
  const items = [
    ...workouts.map((w) => ({ key: w.finishedAt, w, a: null })),
    ...state.activities.map((a) => ({ key: `${a.date}T23:59:59`, w: null, a })),
  ].sort((x, y) => y.key.localeCompare(x.key));

  if (items.length === 0) {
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
      {items.map(({ w, a }) => {
        if (a) {
          const t = activityType(state.activityTypes, a.typeId);
          const pace = paceText(a, t);
          return (
            <Pressable key={`a-${a.id}`} accessibilityRole="button" onPress={() => router.push('/activitats')}>
              <Card>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Txt style={{ fontWeight: '700' }}>
                    {t.emoji} {t.name}
                  </Txt>
                  <Txt muted style={{ fontSize: 13, textTransform: 'capitalize' }}>{formatDate(`${a.date}T12:00:00`)}</Txt>
                </Row>
                <Txt muted style={{ fontSize: 14 }}>
                  {a.minutes} min{a.km ? ` · ${fmtNum(a.km)} km` : ''}
                  {pace ? ` · ${pace}` : ''}
                </Txt>
              </Card>
            </Pressable>
          );
        }
        if (!w) return null;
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
                <H2>{w.extra ?? (w.adapted ? 'Sessió adaptada' : dayName(w.dayKey))}</H2>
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
