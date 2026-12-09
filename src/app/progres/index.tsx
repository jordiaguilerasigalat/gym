import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, Card, H2, Label, Row, Screen, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { getDays, getExercise, type Exercise } from '@/data/plan';
import { useDayName, useStore } from '@/data/store';
import { localDateKey } from '@/logic/dates';
import { fmtKg, fmtNum } from '@/logic/format';
import {
  exerciseSeries,
  metricFor,
  mondayKey,
  personalRecords,
  setsPerMuscle,
  totalVolume,
  trainedDays,
  trend,
  weekStreak,
} from '@/logic/stats';

const MONTHS = ['Gener', 'Febrer', 'Març', 'Abril', 'Maig', 'Juny', 'Juliol', 'Agost', 'Setembre', 'Octubre', 'Novembre', 'Desembre'];
const WEEK_HEAD = ['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg'];

export default function Progres() {
  const c = useColors();
  const { state } = useStore();
  const dayName = useDayName();
  const goal = Math.max(1, state.settings.trainingWeekdays.length);
  const workouts = state.workouts;
  const today = new Date();
  const streak = weekStreak(workouts, goal, today);
  const thisWeek = mondayKey(today);
  const muscles = setsPerMuscle(workouts, thisWeek);
  const maxMuscle = Math.max(1, ...muscles.map((m) => m.sets));

  // Exercicis del pla per dies i, a banda, els que tenen historial però ja no estan en el pla
  const inPlan = new Set(getDays().flatMap((d) => d.exercises.map((e) => e.id)));
  const others = [...new Set(workouts.flatMap((w) => w.exercises.filter((e) => e.sets.length > 0).map((e) => e.exerciseId)))]
    .filter((id) => !inPlan.has(id))
    .map((id) => getExercise(id))
    .filter((e): e is Exercise => !!e);
  const groups = [
    ...getDays().map((d) => ({ key: d.key as string, label: `Dia ${d.key} · ${dayName(d.key)}`, exercises: d.exercises })),
    ...(others.length ? [{ key: 'altres', label: 'Altres exercicis (fora del pla)', exercises: others }] : []),
  ];

  if (workouts.length === 0) {
    return (
      <Screen>
        <Card>
          <H2>Encara no hi ha dades</H2>
          <Txt muted>Fes el primer entrenament i ací veuràs el calendari, la ratxa i l’evolució de cada exercici.</Txt>
        </Card>
        <Button title="Tornar a l’inici" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Row>
        <Stat label="Ratxa" value={`${streak.current}`} unit={streak.current === 1 ? 'setmana' : 'setmanes'} />
        <Stat label="Rècord" value={`${streak.best}`} unit={streak.best === 1 ? 'setmana' : 'setmanes'} />
        <Stat label="Sessions" value={`${workouts.length}`} unit="en total" />
      </Row>
      <Txt muted style={{ fontSize: 13 }}>
        La ratxa compta les setmanes seguides amb {goal} entrenaments. Volum total mogut:{' '}
        {fmtNum(Math.round(totalVolume(workouts)))} kg.
      </Txt>

      <Calendar trained={trainedDays(workouts)} />

      <Card>
        <H2>Sèries per grup muscular</H2>
        <Txt muted style={{ fontSize: 13 }}>Aquesta setmana (des de dilluns)</Txt>
        {muscles.map((m) => (
          <Row key={m.muscle}>
            <Txt style={{ width: 150, fontSize: 14 }} numberOfLines={1}>{m.muscle}</Txt>
            <View style={{ flex: 1, height: 14, backgroundColor: c.input, borderRadius: 7, overflow: 'hidden' }}>
              <View style={{ width: `${(m.sets / maxMuscle) * 100}%`, height: '100%', backgroundColor: c.accent, borderRadius: 7 }} />
            </View>
            <Txt style={{ width: 26, textAlign: 'right', fontSize: 14, fontWeight: '700' }}>{m.sets}</Txt>
          </Row>
        ))}
      </Card>

      {groups.map((d) => (
        <Card key={d.key}>
          <Label>{d.label}</Label>
          {d.exercises.map((ex) => {
            const series = exerciseSeries(workouts, ex.id);
            const pr = personalRecords(series);
            const t = trend(series, metricFor(ex));
            const summary =
              series.length === 0
                ? 'Sense dades encara'
                : ex.kind === 'time'
                  ? `Millor: ${fmtNum(pr.mostReps?.reps ?? 0)} s`
                  : pr.heaviest
                    ? `Màxim: ${fmtKg(pr.heaviest.weight)} × ${pr.heaviest.reps}`
                    : `Millor: ${pr.mostReps?.reps ?? 0} reps`;
            return (
              <Pressable
                key={ex.id}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/progres/[exerciseId]', params: { exerciseId: ex.id } })}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  paddingVertical: 8,
                  borderTopWidth: 1,
                  borderColor: c.border,
                  opacity: pressed ? 0.6 : 1,
                })}>
                <View style={{ flex: 1 }}>
                  <Txt numberOfLines={1}>{ex.name}</Txt>
                  <Txt muted style={{ fontSize: 13 }}>
                    {summary}
                    {series.length > 0 ? ` · ${series.length} ${series.length === 1 ? 'sessió' : 'sessions'}` : ''}
                  </Txt>
                </View>
                {t != null && (
                  <Text style={{ color: t > 0 ? c.success : t < 0 ? c.danger : c.textSecondary, fontWeight: '700' }}>
                    {t > 0 ? '▲' : t < 0 ? '▼' : '='} {fmtNum(Math.round(Math.abs(t)))} %
                  </Text>
                )}
                <Txt muted>›</Txt>
              </Pressable>
            );
          })}
        </Card>
      ))}
    </Screen>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <Card style={{ flex: 1, padding: 12, gap: 0 }}>
      <Label>{label}</Label>
      <Txt style={{ fontSize: 26, lineHeight: 32, fontWeight: '800' }}>{value}</Txt>
      <Txt muted style={{ fontSize: 12 }}>{unit}</Txt>
    </Card>
  );
}

function Calendar({ trained }: { trained: Map<string, string> }) {
  const c = useColors();
  const now = new Date();
  const [offset, setOffset] = useState(0);
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const year = first.getFullYear();
  const month = first.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const todayKey = localDateKey(now);

  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);
  const count = [...trained.keys()].filter((k) => k.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`)).length;

  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <Button small variant="secondary" title="‹" onPress={() => setOffset((o) => o - 1)} />
        <View style={{ alignItems: 'center' }}>
          <H2>
            {MONTHS[month]} {year}
          </H2>
          <Txt muted style={{ fontSize: 13 }}>
            {count} {count === 1 ? 'entrenament' : 'entrenaments'}
          </Txt>
        </View>
        <Button small variant="secondary" title="›" disabled={offset >= 0} onPress={() => setOffset((o) => o + 1)} />
      </Row>
      <View style={{ flexDirection: 'row' }}>
        {WEEK_HEAD.map((d) => (
          <Txt key={d} muted style={{ flex: 1, textAlign: 'center', fontSize: 12 }}>{d}</Txt>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((day, i) => {
          const key = day ? localDateKey(new Date(year, month, day)) : '';
          const done = day ? trained.get(key) : undefined;
          const isToday = key === todayKey;
          return (
            <View key={i} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 3 }}>
              {day && (
                <View
                  style={{
                    flex: 1,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: done ? c.accent : 'transparent',
                    borderWidth: isToday ? 1.5 : 0,
                    borderColor: c.accent,
                  }}>
                  <Text style={{ color: done ? c.accentText : c.text, fontWeight: done || isToday ? '800' : '400', fontSize: 14 }}>
                    {day}
                  </Text>
                  {done && <Text style={{ color: c.accentText, fontSize: 9, fontWeight: '700' }}>{done}</Text>}
                </View>
              )}
            </View>
          );
        })}
      </View>
    </Card>
  );
}
