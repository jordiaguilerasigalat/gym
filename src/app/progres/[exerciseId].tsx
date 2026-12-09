// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ExerciseImage } from '@/components/exercise-image';
import { TechniqueBox } from '@/components/technique';
import { LineChart } from '@/components/line-chart';
import { Button, Card, H2, Row, Screen, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { getExercise, LOAD_LABEL, muscleOf } from '@/data/plan';
import { useStore } from '@/data/store';
import { formatDate } from '@/logic/dates';
import { fmtKg, fmtNum } from '@/logic/format';
import { formatSets } from '@/logic/progression';
import { exerciseSeries, personalRecords, trend, type Point } from '@/logic/stats';

type MetricKey = 'e1rm' | 'maxWeight' | 'volume' | 'bestReps';

export default function ExerciseProgress() {
  const c = useColors();
  const { exerciseId } = useLocalSearchParams<{ exerciseId: string }>();
  const { state } = useStore();
  const ex = getExercise(exerciseId);

  const metrics: { key: MetricKey; label: string; fmt: (v: number) => string }[] = !ex
    ? []
    : ex.kind === 'time'
      ? [{ key: 'bestReps', label: 'Millor temps', fmt: (v) => `${fmtNum(Math.round(v))} s` }]
      : [
          { key: 'e1rm', label: '1RM estimat', fmt: (v) => fmtKg(Math.round(v * 10) / 10) },
          { key: 'maxWeight', label: 'Pes màxim', fmt: (v) => fmtKg(Math.round(v * 10) / 10) },
          { key: 'volume', label: 'Volum', fmt: (v) => `${fmtNum(Math.round(v))} kg` },
          { key: 'bestReps', label: 'Reps', fmt: (v) => fmtNum(Math.round(v)) },
        ];
  const [metric, setMetric] = useState<MetricKey | null>(null);

  if (!ex) {
    return (
      <Screen>
        <Txt>No s’ha trobat l’exercici.</Txt>
        <Button title="Tornar" onPress={() => router.back()} />
      </Screen>
    );
  }

  const series = exerciseSeries(state.workouts, ex.id);
  const pr = personalRecords(series);
  const noWeight = series.every((p) => p.maxWeight <= 0);
  const current = metrics.find((m) => m.key === (metric ?? (noWeight ? 'bestReps' : metrics[0].key))) ?? metrics[0];
  const value = (p: Point) => p[current.key];
  const t = trend(series, value);
  const shortDate = (iso: string) => {
    const d = new Date(iso);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  };

  return (
    <>
      <Stack.Screen options={{ title: ex.name }} />
      <Screen>
        <Txt muted style={{ fontSize: 13 }}>
          {muscleOf(ex.id) ?? 'Altres'} · {ex.sets} × {ex.repMin}–{ex.repMax}
          {ex.kind === 'time' ? ' s' : ''} · {LOAD_LABEL[ex.load]}
        </Txt>
        <ExerciseImage id={ex.id} height={200} />
        <TechniqueBox id={ex.id} />

        {series.length === 0 ? (
          <Card>
            <H2>Encara no hi ha dades</H2>
            <Txt muted>Quan registres este exercici apareixerà ací la seua evolució.</Txt>
          </Card>
        ) : (
          <>
            <Card>
              {metrics.length > 1 && (
                <Row style={{ flexWrap: 'wrap', gap: 6 }}>
                  {metrics.map((m) => {
                    const sel = m.key === current.key;
                    return (
                      <Pressable
                        key={m.key}
                        accessibilityRole="button"
                        onPress={() => setMetric(m.key)}
                        style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: sel ? c.accent : c.input }}>
                        <Text style={{ color: sel ? c.accentText : c.text, fontWeight: '600', fontSize: 13 }}>{m.label}</Text>
                      </Pressable>
                    );
                  })}
                </Row>
              )}
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt style={{ fontWeight: '700' }}>{current.label}</Txt>
                {t != null && (
                  <Text style={{ color: t > 0 ? c.success : t < 0 ? c.danger : c.textSecondary, fontWeight: '700' }}>
                    {t > 0 ? '▲' : t < 0 ? '▼' : '='} {fmtNum(Math.round(Math.abs(t)))} % des de l’inici
                  </Text>
                )}
              </Row>
              <LineChart points={series.map((p) => ({ label: shortDate(p.date), value: value(p) }))} format={current.fmt} />
              {current.key === 'e1rm' && (
                <Txt muted style={{ fontSize: 12 }}>
                  1RM estimat: el pes que podries alçar una sola vegada, calculat amb les teues sèries (fórmula d’Epley).
                </Txt>
              )}
            </Card>

            <Card>
              <H2>🏆 Rècords personals</H2>
              {pr.heaviest && (
                <PrRow label="Pes màxim" value={`${fmtKg(pr.heaviest.weight)} × ${pr.heaviest.reps}`} date={pr.heaviest.date} />
              )}
              {pr.bestE1rm && ex.kind === 'reps' && (
                <PrRow
                  label="1RM estimat"
                  value={`${fmtKg(Math.round(pr.bestE1rm.value * 10) / 10)} (${fmtNum(pr.bestE1rm.weight)}×${pr.bestE1rm.reps})`}
                  date={pr.bestE1rm.date}
                />
              )}
              {pr.bestVolume && ex.kind === 'reps' && (
                <PrRow label="Volum en una sessió" value={`${fmtNum(Math.round(pr.bestVolume.value))} kg`} date={pr.bestVolume.date} />
              )}
              {pr.mostReps && (
                <PrRow
                  label={ex.kind === 'time' ? 'Sèrie més llarga' : 'Més reps en una sèrie'}
                  value={ex.kind === 'time' ? `${fmtNum(pr.mostReps.reps)} s` : `${pr.mostReps.reps}${pr.mostReps.weight > 0 ? ` amb ${fmtKg(pr.mostReps.weight)}` : ''}`}
                  date={pr.mostReps.date}
                />
              )}
            </Card>

            <Card>
              <H2>Sessions</H2>
              {[...series].reverse().map((p) => (
                <Pressable
                  key={p.workoutId}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/historial/[id]', params: { id: p.workoutId } })}
                  style={({ pressed }) => ({ paddingVertical: 6, borderTopWidth: 1, borderColor: c.border, opacity: pressed ? 0.6 : 1 })}>
                  <Txt muted style={{ fontSize: 13, textTransform: 'capitalize' }}>{formatDate(p.date)}</Txt>
                  <Txt>{formatSets(ex, p.sets)}</Txt>
                </Pressable>
              ))}
            </Card>
          </>
        )}
      </Screen>
    </>
  );
}

function PrRow({ label, value, date }: { label: string; value: string; date: string }) {
  return (
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <View style={{ flex: 1 }}>
        <Txt>{label}</Txt>
        <Txt muted style={{ fontSize: 12 }}>{formatDate(date)}</Txt>
      </View>
      <Txt style={{ fontWeight: '800' }}>{value}</Txt>
    </Row>
  );
}
