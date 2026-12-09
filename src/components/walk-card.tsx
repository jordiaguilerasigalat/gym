// Caminada d'un toc a l'inici, amb els avisos de cames carregades i de setmana fluixa.
'use no memo';

import { router } from 'expo-router';

import { Button, Card, Label, Notice, Row, Txt } from '@/components/ui';
import { getExercise, muscleOf } from '@/data/plan';
import { useStore } from '@/data/store';
import { localDateKey } from '@/logic/dates';
import { fmtNum } from '@/logic/format';
import { legsLoaded, walkDefaults, walkOn, walkTrend, WALK_TYPE } from '@/logic/walks';

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export function WalkCard() {
  const { state, saveActivity, deleteActivity, setActiveActivity } = useStore();
  const today = localDateKey(new Date());
  const done = walkOn(state.activities, today);
  const def = walkDefaults(state.activities);
  const legs = legsLoaded(state.workouts, getExercise, muscleOf, today);
  const trend = walkTrend(state.activities, today);

  const save = () =>
    saveActivity({ id: newId(), date: today, typeId: WALK_TYPE, minutes: def.minutes, km: def.km, effort: legs ? 'suau' : 'moderat' });

  return (
    <Card>
      <Label>🚶 Caminada d’hui</Label>
      {done ? (
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt style={{ flex: 1 }}>
            ✓ Feta: {done.km != null ? `${fmtNum(done.km)} km · ` : ''}
            {done.minutes} min
          </Txt>
          <Button small variant="ghost" title="Desfer" onPress={() => deleteActivity(done.id)} />
        </Row>
      ) : (
        <>
          {!state.activeActivity && (
            <Button
              title="▶ Començar caminada (cronòmetre)"
              onPress={() => {
                setActiveActivity({ typeId: WALK_TYPE, startedAt: Date.now() });
                router.push('/activitats');
              }}
            />
          )}
          <Button variant="secondary" title={`Ja l’he feta (${fmtNum(def.km)} km · ${def.minutes} min)`} onPress={save} />
          <Button small variant="ghost" title="Una altra distància o activitat ›" onPress={() => router.push('/activitats')} />
        </>
      )}
      {!done && legs && (
        <Notice tone="keep">
          {legs === 'hui' ? 'Hui has fet cames' : 'Ahir vas fer cames'}: la caminada, a ritme suau. Ajuda a recuperar sense restar força per a la pròxima sessió.
        </Notice>
      )}
      {trend.low && (
        <Notice tone="warn">
          {`Esta setmana portes ${trend.last7} ${trend.last7 === 1 ? 'caminada' : 'caminades'} i normalment en fas unes ${Math.round(trend.avg!)}. Les caminades són el teu cardio: intenta recuperar el ritme.`}
        </Notice>
      )}
      {trend.last7 > 0 && (
        <Txt muted style={{ fontSize: 12 }}>
          Últims 7 dies: {trend.last7} {trend.last7 === 1 ? 'caminada' : 'caminades'}
          {trend.km7 > 0 ? ` · ${fmtNum(Math.round(trend.km7 * 10) / 10)} km` : ''}
        </Txt>
      )}
    </Card>
  );
}
