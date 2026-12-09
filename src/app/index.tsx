import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { BackupReminder } from '@/components/backup';
import { WhatsNew } from '@/components/whats-new';
import { ExerciseThumb } from '@/components/exercise-image';
import { Button, Card, H1, H2, Label, Notice, Row, Screen, Toggle, Txt } from '@/components/ui';
import { Spacing, useColors } from '@/constants/theme';
import { getDays, getDay, type DayKey } from '@/data/plan';
import { BLOCK_META, blockFinished, blockKind, deloadAdvice, isDeloadWeek, weekInfo } from '@/logic/blocks';
import { confirm } from '@/logic/confirm';
import { useDayName, useStore } from '@/data/store';
import { currentReview, waistDue } from '@/logic/body';
import { formatDate, localDateKey, weekdayName, weekOfBlock } from '@/logic/dates';
import { lastLogs, suggestFor } from '@/logic/progression';
import { isTrainingDay, nextDayKey, workoutsThisWeek } from '@/logic/schedule';

export default function Home() {
  const c = useColors();
  const { ready, state, startWorkout, startNextBlock } = useStore();
  const dayName = useDayName();
  const today = new Date();
  const todayKey = localDateKey(today);
  const week = state.startDate ? weekOfBlock(state.startDate, todayKey) : 1;
  const info = weekInfo(week, state.block);
  const next = nextDayKey(state.workouts);
  const trainingToday = isTrainingDay(state.settings.trainingWeekdays, today);
  const goal = Math.max(1, state.settings.trainingWeekdays.length);

  const [picked, setPicked] = useState<DayKey | null>(null);
  const [quick, setQuick] = useState(false);
  const [deloadChoice, setDeload] = useState<boolean | null>(null);
  const dayKey = picked ?? next;
  const day = getDay(dayKey)!;
  const deload = deloadChoice ?? isDeloadWeek(week, state.block);

  // Drecera de la icona: «Entrenar» obri la sessió en marxa o comença la que toca
  const { accio } = useLocalSearchParams<{ accio?: string }>();
  useEffect(() => {
    if (!ready || accio !== 'entrenar') return;
    router.setParams({ accio: undefined });
    if (!state.active) startWorkout(next, { quick: false, deload: isDeloadWeek(week, state.block) });
    router.push('/entrenament');
  }, [ready, accio]); // eslint-disable-line react-hooks/exhaustive-deps

  const finished = !!state.startDate && blockFinished(week, state.block);
  const nextKind = blockKind(state.block + 1);
  const advice = deloadAdvice(state.workouts, getDays(), today);

  if (!ready) return <Screen><Txt muted>Carregant…</Txt></Screen>;

  const done = workoutsThisWeek(state.workouts, today);
  const last = [...state.workouts].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))[0];
  const trainedToday = last && localDateKey(new Date(last.finishedAt)) === todayKey;
  const weighedToday = state.body.some((b) => b.date === todayKey && b.weight != null);
  const waist = waistDue(state, todayKey);
  const review = currentReview(state, todayKey);
  const reviewPending = review && !('pending' in review) && !review.done ? review : null;

  const start = () => {
    startWorkout(dayKey, { quick, deload });
    router.push('/entrenament');
  };

  return (
    <Screen>
      <View style={{ gap: 2 }}>
        <Txt muted style={{ textTransform: 'capitalize' }}>{weekdayName(today)}</Txt>
        <H1>{trainedToday ? 'Entrenament fet! 💪' : trainingToday ? 'Hui toca entrenar' : 'Hui no és dia de gimnàs'}</H1>
        {!trainedToday && !trainingToday && (
          <Txt muted>Però si hi vas, et toca el {dayName(next)}. Pots canviar els teus dies en Ajustos.</Txt>
        )}
      </View>

      <WhatsNew />
      {!state.active && <BackupReminder />}

      {state.active && (
        <Card style={{ borderColor: c.accent, borderWidth: 1.5 }}>
          <H2>Tens un entrenament a mitges</H2>
          <Txt muted>{dayName(state.active.dayKey)} · començat {formatDate(state.active.startedAt)}</Txt>
          <Button title="Continuar entrenament" onPress={() => router.push('/entrenament')} />
        </Card>
      )}

      {(!weighedToday || waist != null || reviewPending) && (
        <Pressable accessibilityRole="button" onPress={() => router.push('/cos')}>
          <Card>
            <Label>Cos i hàbits</Label>
            {reviewPending && <Notice tone="warn">📋 Toca la revisió del dia {reviewPending.day}: mira si cal ajustar les calories.</Notice>}
            {waist != null && <Notice tone="warn">📏 Toca mesurar la cintura (dia {waist} del bloc).</Notice>}
            {!weighedToday && <Txt>⚖️ Apunta el pes d’hui (en dejú) i com has dormit ›</Txt>}
          </Card>
        </Pressable>
      )}

      <Card>
        <Label>
          {state.startDate ? `Bloc ${state.block} · setmana ${week}` : BLOCK_META[blockKind(state.block)].title}
        </Label>
        <H2>{info.goal}</H2>
        <Txt>
          Esforç: <Txt style={{ fontWeight: '700' }}>RIR {info.rir}</Txt> · {info.weight}
        </Txt>
        {!state.startDate && <Txt muted>El bloc comença el dia que fas el primer entrenament.</Txt>}
        {state.block === 1 && week > 4 && week < 7 && (
          <Notice tone="keep">Has acabat el mes 1. Fes 2 setmanes més pujant càrregues i després una de descàrrega.</Notice>
        )}
        {info.deload && <Notice tone="warn">Setmana de descàrrega: 2 sèries per exercici i sense apurar.</Notice>}
        {!info.deload && advice.suggest && !finished && week >= 3 && (
          <Notice tone="warn">
            Sembla que toca descansar: {advice.stalled.length >= 2 ? `${advice.stalled.join(', ')} no pugen i ja vas al límit` : ''}
            {advice.stalled.length >= 2 && advice.painCount >= 3 ? ', i ' : ''}
            {advice.painCount >= 3 ? `has marcat ${advice.painCount} molèsties en 2 setmanes` : ''}. Fes la pròxima sessió en descàrrega (activa
            «Descàrrega» abans de començar).
          </Notice>
        )}
        {finished && (
          <View style={{ gap: Spacing.sm }}>
            <Notice tone="up">
              Has acabat el bloc {state.block}! El pròxim és un {BLOCK_META[nextKind].title.toLowerCase()}. {BLOCK_META[nextKind].summary}
            </Notice>
            {BLOCK_META[nextKind].changes.map((t) => (
              <Txt key={t} muted style={{ fontSize: 13 }}>
                • {t}
              </Txt>
            ))}
            <Button
              title={`Començar el bloc ${state.block + 1}`}
              onPress={() =>
                confirm(
                  `Bloc ${state.block + 1}`,
                  'La setmana 1 començarà hui i el pla s’ajustarà. Podràs canviar-lo en el Pla. L’historial no s’esborra.',
                  'Començar',
                  startNextBlock,
                )
              }
            />
          </View>
        )}
        <Row style={{ marginTop: Spacing.xs, flexWrap: 'wrap' }}>
          <Txt muted>Aquesta setmana:</Txt>
          {Array.from({ length: goal }, (_, i) => (
            <View key={i} style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: i < done ? c.success : c.input }} />
          ))}
          <Txt muted>
            {done}/{goal}
          </Txt>
        </Row>
      </Card>

      {!state.active && (
        <Card>
          <Label>Pròxim entrenament</Label>
          <Row style={{ gap: Spacing.sm, alignItems: 'stretch' }}>
            {getDays().map((d) => {
              const sel = d.key === dayKey;
              return (
                <Pressable
                  key={d.key}
                  accessibilityRole="button"
                  onPress={() => setPicked(d.key)}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    paddingHorizontal: 6,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: sel ? c.accent : c.input,
                  }}>
                  <Text style={{ color: sel ? c.accentText : c.text, fontWeight: '800', fontSize: 18 }}>{d.key}</Text>
                  <Text
                    numberOfLines={2}
                    style={{ color: sel ? c.accentText : c.textSecondary, fontSize: 12, textAlign: 'center' }}>
                    {dayName(d.key)}
                  </Text>
                </Pressable>
              );
            })}
          </Row>
          {dayKey === next && last && (
            <Txt muted>Et toca el {dayName(next)} perquè l’últim que vas fer va ser el {dayName(last.dayKey)}.</Txt>
          )}

          <Txt muted style={{ fontSize: 12, marginTop: Spacing.xs }}>Toca un exercici per a veure com es fa.</Txt>
          <View style={{ gap: 6 }}>
            {day.exercises.map((ex, i) => {
              const s = suggestFor(ex, lastLogs(state.workouts, ex.id));
              return (
                <Pressable
                  key={ex.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Veure com es fa ${ex.name}`}
                  onPress={() => router.push({ pathname: '/exercicis/[id]', params: { id: ex.id } })}
                  style={({ pressed }) => ({ flexDirection: 'row', gap: 8, alignItems: 'center', opacity: pressed ? 0.6 : 1 })}>
                  <Txt muted style={{ width: 18 }}>{i + 1}.</Txt>
                  <ExerciseThumb id={ex.id} size={40} />
                  <View style={{ flex: 1 }}>
                    <Txt numberOfLines={1}>{ex.name}</Txt>
                    <Txt muted style={{ fontSize: 13 }}>
                      {ex.sets} × {ex.repMin}–{ex.repMax}
                      {ex.kind === 'time' ? ' s' : ''}
                      {s.weight != null ? ` · ${String(s.weight).replace('.', ',')} kg` : ''}
                      {s.tone === 'up' ? ' ⬆︎' : ''}
                    </Txt>
                  </View>
                  <Txt muted>›</Txt>
                </Pressable>
              );
            })}
          </View>

          <Row style={{ flexWrap: 'wrap', marginTop: Spacing.xs }}>
            <Toggle label="Vaig amb pressa" value={quick} onChange={setQuick} />
            <Toggle label="Descàrrega" value={deload} onChange={setDeload} />
          </Row>
          {quick && <Txt muted style={{ fontSize: 13 }}>Es retalla 1 sèrie dels exercicis 5 i 6.</Txt>}
          <Button title={`Començar: ${dayName(dayKey)}`} onPress={start} />
        </Card>
      )}

      <Row>
        <Button style={{ flex: 1 }} variant="secondary" title="Progrés" onPress={() => router.push('/progres')} />
        <Button style={{ flex: 1 }} variant="secondary" title="Cos" onPress={() => router.push('/cos')} />
        <Button style={{ flex: 1 }} variant="secondary" title="Historial" onPress={() => router.push('/historial')} />
      </Row>
      <Row>
        <Button style={{ flex: 1 }} variant="secondary" title="Pla" onPress={() => router.push('/pla')} />
        <Button style={{ flex: 1 }} variant="secondary" title="Exercicis" onPress={() => router.push('/exercicis')} />
        <Button style={{ flex: 1 }} variant="secondary" title="Ajustos" onPress={() => router.push('/ajustos')} />
      </Row>

      {last && (
        <Txt muted style={{ textAlign: 'center', fontSize: 13 }}>
          Últim entrenament: {dayName(last.dayKey)}, {formatDate(last.finishedAt)} · {state.workouts.length} en total
        </Txt>
      )}
    </Screen>
  );
}
