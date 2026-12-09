// Caminada d'un toc a l'inici, amb els avisos de cames carregades i de setmana fluixa.
'use no memo';

import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Button, Card, Label, Notice, Row, Toggle, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { EFFORT_LABEL, type Effort } from '@/data/activities';
import { getExercise, muscleOf } from '@/data/plan';
import { useStore } from '@/data/store';
import { localDateKey } from '@/logic/dates';
import { fmtNum, parseNum } from '@/logic/format';
import { legsLoaded, walkDefaults, walkOn, walkTrend, WALK_TYPE } from '@/logic/walks';

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export function WalkCard() {
  const { state, saveActivity, deleteActivity, setActiveActivity } = useStore();
  const today = localDateKey(new Date());
  const done = walkOn(state.activities, today);
  const def = walkDefaults(state.activities);
  const legs = legsLoaded(state.workouts, getExercise, muscleOf, today);
  const trend = walkTrend(state.activities, today);

  const c = useColors();
  // Apuntar-la a mà (si no has posat el cronòmetre): km i minuts de l'última, que pots canviar
  const [manual, setManual] = useState(false);
  const [km, setKm] = useState('');
  const [min, setMin] = useState('');
  const [effort, setEffort] = useState<Effort>('moderat');
  const kmN = parseNum(km);
  const minN = parseNum(min);
  const open = () => {
    setKm(fmtNum(def.km));
    setMin(String(def.minutes));
    setEffort(legs ? 'suau' : 'moderat');
    setManual(true);
  };
  const save = () => {
    if (!minN || minN <= 0) return;
    saveActivity({ id: newId(), date: today, typeId: WALK_TYPE, minutes: Math.round(minN), km: kmN && kmN > 0 ? kmN : undefined, effort });
    setManual(false);
  };
  const input = { color: c.text, backgroundColor: c.input, borderRadius: 10, padding: 12, fontSize: 16 } as const;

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
          {manual ? (
            <View style={{ gap: 8 }}>
              <Row>
                <View style={{ flex: 1, gap: 4 }}>
                  <Txt muted style={{ fontSize: 13 }}>Km</Txt>
                  <TextInput accessibilityLabel="Km de la caminada" value={km} onChangeText={setKm} keyboardType="decimal-pad" inputMode="decimal" style={input} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Txt muted style={{ fontSize: 13 }}>Minuts</Txt>
                  <TextInput accessibilityLabel="Minuts de la caminada" value={min} onChangeText={setMin} keyboardType="numeric" inputMode="numeric" style={input} />
                </View>
              </Row>
              <Row style={{ gap: 6 }}>
                {(Object.keys(EFFORT_LABEL) as Effort[]).map((e) => (
                  <Toggle key={e} label={EFFORT_LABEL[e]} value={effort === e} onChange={() => setEffort(e)} />
                ))}
              </Row>
              <Row>
                <Button style={{ flex: 1 }} title="Guardar caminada" disabled={!minN || minN <= 0} onPress={save} />
                <Button variant="ghost" title="Cancel·lar" onPress={() => setManual(false)} />
              </Row>
            </View>
          ) : (
            <Button variant="secondary" title="✎ Ja l’he feta: apuntar-la" onPress={open} />
          )}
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
