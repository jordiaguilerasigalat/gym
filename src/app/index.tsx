import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, Card, H1, H2, Label, Notice, Row, Screen, Toggle, Txt } from '@/components/ui';
import { Spacing, useColors } from '@/constants/theme';
import { DAYS, getDay, weekInfo, type DayKey } from '@/data/plan';
import { useStore } from '@/data/store';
import { formatDate, localDateKey, weekdayName, weekOfBlock } from '@/logic/dates';
import { lastLogs, suggestFor } from '@/logic/progression';
import { nextDayKey, scheduledToday, workoutsThisWeek } from '@/logic/schedule';

export default function Home() {
  const c = useColors();
  const { ready, state, startWorkout } = useStore();
  const today = new Date();
  const week = state.startDate ? weekOfBlock(state.startDate, localDateKey(today)) : 1;
  const info = weekInfo(week);
  const next = nextDayKey(state.workouts);
  const scheduled = scheduledToday(today);

  const [picked, setPicked] = useState<DayKey | null>(null);
  const [quick, setQuick] = useState(false);
  const [deloadChoice, setDeload] = useState<boolean | null>(null);
  const dayKey = picked ?? next;
  const day = getDay(dayKey)!;
  const deload = deloadChoice ?? week === 7;

  if (!ready) return <Screen><Txt muted>Carregant…</Txt></Screen>;

  const done = workoutsThisWeek(state.workouts, today);
  const last = [...state.workouts].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))[0];

  const start = () => {
    startWorkout(dayKey, { quick, deload });
    router.push('/entrenament');
  };

  return (
    <Screen>
      <View style={{ gap: 2 }}>
        <Txt muted style={{ textTransform: 'capitalize' }}>{weekdayName(today)}</Txt>
        <H1>{scheduled ? `Hui toca entrenar` : `Hui és dia de descans`}</H1>
      </View>

      {state.active && (
        <Card style={{ borderColor: c.accent, borderWidth: 1.5 }}>
          <H2>Tens un entrenament a mitges</H2>
          <Txt muted>{getDay(state.active.dayKey)?.name} · començat {formatDate(state.active.startedAt)}</Txt>
          <Button title="Continuar entrenament" onPress={() => router.push('/entrenament')} />
        </Card>
      )}

      <Card>
        <Label>{state.startDate ? `Setmana ${week} del bloc` : 'Bloc de 4 setmanes'}</Label>
        <H2>{info.goal}</H2>
        <Txt>
          Esforç: <Txt style={{ fontWeight: '700' }}>RIR {info.rir}</Txt> · {info.weight}
        </Txt>
        {!state.startDate && <Txt muted>El bloc comença el dia que fas el primer entrenament.</Txt>}
        {week > 4 && week < 7 && <Notice tone="keep">Has acabat el mes 1. Fes 2–3 setmanes més pujant càrregues i després una de descàrrega.</Notice>}
        {week === 7 && <Notice tone="warn">Setmana de descàrrega: 2 sèries per exercici i sense apurar.</Notice>}
        <Row style={{ marginTop: Spacing.xs }}>
          <Txt muted>Aquesta setmana:</Txt>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: i < done ? c.success : c.input }}
            />
          ))}
          <Txt muted>{Math.min(done, 3)}/3</Txt>
        </Row>
      </Card>

      {!state.active && (
        <Card>
          <Label>Pròxim entrenament</Label>
          <Row style={{ gap: Spacing.sm }}>
            {DAYS.map((d) => {
              const sel = d.key === dayKey;
              return (
                <Pressable
                  key={d.key}
                  accessibilityRole="button"
                  onPress={() => setPicked(d.key)}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: 12,
                    alignItems: 'center',
                    backgroundColor: sel ? c.accent : c.input,
                  }}>
                  <Text style={{ color: sel ? c.accentText : c.text, fontWeight: '800', fontSize: 17 }}>{d.name}</Text>
                  <Text style={{ color: sel ? c.accentText : c.textSecondary, fontSize: 12 }}>{d.weekdayName}</Text>
                </Pressable>
              );
            })}
          </Row>
          {dayKey === next && state.workouts.length > 0 && (
            <Txt muted>Et toca el {day.name} perquè l’últim que vas fer va ser el {getDay(last.dayKey)?.name}.</Txt>
          )}

          <View style={{ gap: 6, marginTop: Spacing.xs }}>
            {day.exercises.map((ex, i) => {
              const s = suggestFor(ex, lastLogs(state.workouts, ex.id));
              return (
                <View key={ex.id} style={{ flexDirection: 'row', gap: 8 }}>
                  <Txt muted style={{ width: 18 }}>{i + 1}.</Txt>
                  <View style={{ flex: 1 }}>
                    <Txt numberOfLines={1}>{ex.name}</Txt>
                    <Txt muted style={{ fontSize: 13 }}>
                      {ex.sets} × {ex.repMin}–{ex.repMax}
                      {ex.kind === 'time' ? ' s' : ''}
                      {s.weight != null ? ` · ${String(s.weight).replace('.', ',')} kg` : ''}
                      {s.tone === 'up' ? ' ⬆︎' : ''}
                    </Txt>
                  </View>
                </View>
              );
            })}
          </View>

          <Row style={{ flexWrap: 'wrap', marginTop: Spacing.xs }}>
            <Toggle label="Vaig amb pressa" value={quick} onChange={setQuick} />
            <Toggle label="Descàrrega" value={deload} onChange={setDeload} />
          </Row>
          {quick && <Txt muted style={{ fontSize: 13 }}>Es retalla 1 sèrie dels exercicis 5 i 6.</Txt>}
          <Button title={`Començar ${day.name}`} onPress={start} />
        </Card>
      )}

      <Row>
        <Button style={{ flex: 1 }} variant="secondary" title="Progrés" onPress={() => router.push('/progres')} />
        <Button style={{ flex: 1 }} variant="secondary" title="Historial" onPress={() => router.push('/historial')} />
        <Button style={{ flex: 1 }} variant="secondary" title="Pla" onPress={() => router.push('/pla')} />
      </Row>

      {last && (
        <Txt muted style={{ textAlign: 'center', fontSize: 13 }}>
          Últim entrenament: {getDay(last.dayKey)?.name}, {formatDate(last.finishedAt)} · {state.workouts.length} en total
        </Txt>
      )}
    </Screen>
  );
}
