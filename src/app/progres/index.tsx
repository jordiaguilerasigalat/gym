// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { BodyMap } from '@/components/body-map';
import { DualLineChart } from '@/components/line-chart';
import { monthSummary, recordEvents } from '@/logic/records';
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
import { strengthVsWeight, weekSummary } from '@/logic/summary';
import { addDays } from '@/logic/body';

const MONTHS = ['Gener', 'Febrer', 'Març', 'Abril', 'Maig', 'Juny', 'Juliol', 'Agost', 'Setembre', 'Octubre', 'Novembre', 'Desembre'];
const WEEK_HEAD = ['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg'];

export default function Progres() {
  const c = useColors();
  const { state } = useStore();
  const dayName = useDayName();
  const goal = Math.max(1, state.settings.trainingWeekdays.length);
  const workouts = state.workouts;
  const today = new Date();
  const streak = weekStreak(workouts, goal, today, state.weekGoals);
  const thisWeek = mondayKey(today);
  const muscles = setsPerMuscle(workouts, thisWeek);
  const maxMuscle = Math.max(20, ...muscles.map((m) => m.sets));
  const dual = strengthVsWeight(workouts, state.body, getDays().flatMap((d) => d.exercises), 12, today);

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

      <Button variant="secondary" title="🏆 Rècords personals" onPress={() => router.push('/records')} />
      <Button variant="secondary" title="🎯 Objectius" onPress={() => router.push('/objectius')} />

      <WeekCard />

      <MonthCard />

      {dual.filter((p) => p.b != null).length >= 2 && (
        <Card>
          <H2>Força i pes</H2>
          <Txt muted style={{ fontSize: 13 }}>
            Si la força puja (o es manté) mentre el pes baixa, la recomposició funciona. Força = 1RM estimat dels exercicis principals (100 = primer dia).
          </Txt>
          <DualLineChart
            points={dual}
            formatA={(v) => v.toFixed(1).replace('.', ',')}
            formatB={(v) => String(Math.round(v))}
            labelA="Pes corporal (kg)"
            labelB="Força (%)"
            height={190}
          />
        </Card>
      )}

      <Calendar trained={trainedDays(workouts)} />

      <Card>
        <H2>Sèries per grup muscular</H2>
        <Txt muted style={{ fontSize: 13 }}>
          Aquesta setmana (des de dilluns). Objectiu per a créixer: 10–20 sèries de treball per grup a la setmana (la franja verda).
        </Txt>
        <BodyMap
          levels={Object.fromEntries(muscles.map((m) => [m.muscle, m.sets / 12]))}
          height={170}
          legend="Com més fosc, més sèries aquesta setmana."
        />
        {muscles.map((m) => (
          <Row key={m.muscle}>
            <Txt style={{ width: 150, fontSize: 14 }} numberOfLines={1}>{m.muscle}</Txt>
            <View style={{ flex: 1, height: 14, backgroundColor: c.input, borderRadius: 7, overflow: 'hidden' }}>
              <View
                style={{
                  position: 'absolute',
                  left: `${(10 / maxMuscle) * 100}%`,
                  width: `${(10 / maxMuscle) * 100}%`,
                  height: '100%',
                  backgroundColor: c.successBg,
                }}
              />
              <View
                style={{
                  width: `${(m.sets / maxMuscle) * 100}%`,
                  height: '100%',
                  backgroundColor: m.sets >= 10 && m.sets <= 20 ? c.success : c.accent,
                  borderRadius: 7,
                }}
              />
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

function WeekCard() {
  const c = useColors();
  const { state } = useStore();
  const s = weekSummary(state.workouts, state.body);
  const goal = Math.max(1, state.settings.trainingWeekdays.length);
  const pct = s.prevVolume > 0 ? Math.round(((s.volume - s.prevVolume) / s.prevVolume) * 100) : null;
  const dw = s.weightAvg != null && s.prevWeightAvg != null ? s.weightAvg - s.prevWeightAvg : null;
  const f1 = (n: number) => n.toFixed(1).replace('.', ',');
  const mon = mondayKey(new Date());
  const acts = state.activities.filter((a) => a.date >= mon);
  const prevActs = state.activities.filter((a) => a.date >= addDays(mon, -7) && a.date < mon);
  const km = acts.reduce((n, a) => n + (a.km ?? 0), 0);
  return (
    <Card>
      <H2>Resum de la setmana</H2>
      <Row style={{ flexWrap: 'wrap', rowGap: 8 }}>
        <Mini label="Sessions" value={`${s.sessions}/${goal}`} sub={`l’anterior: ${s.prevSessions}`} ok={s.sessions >= goal ? true : null} />
        <Mini
          label="Volum"
          value={`${fmtNum(Math.round(s.volume / 100) / 10)} t`}
          sub={s.sessions === 0 ? 'encara cap sessió' : pct == null ? '—' : `${pct > 0 ? '+' : ''}${pct} % vs anterior`}
          ok={s.sessions === 0 || pct == null ? null : pct >= 0}
        />
        <Mini label="Rècords" value={String(s.records)} sub="aquesta setmana" ok={s.records > 0 ? true : null} />
        <Mini
          label="Pes mitjà"
          value={s.weightAvg != null ? `${f1(s.weightAvg)} kg` : '—'}
          sub={dw == null ? 'pesa’t 3–4 dies' : `${dw > 0 ? '+' : ''}${f1(dw)} kg`}
          ok={dw == null ? null : dw <= 0 && dw >= -0.6}
        />
        <Mini
          label="Caminades i altres"
          value={`${acts.length}${km > 0 ? ` · ${f1(km)} km` : ''}`}
          sub={`l’anterior: ${prevActs.length}`}
          ok={acts.length > 0 ? true : null}
        />
      </Row>
      <Txt muted style={{ fontSize: 12, color: c.textSecondary }}>Volum = kg × repeticions de les sèries de treball (sense escalfament).</Txt>
    </Card>
  );
}

function Mini({ label, value, sub, ok }: { label: string; value: string; sub: string; ok: boolean | null }) {
  const c = useColors();
  return (
    <View style={{ width: '47%', gap: 1 }}>
      <Label>{label}</Label>
      <Text style={{ color: ok == null ? c.text : ok ? c.success : c.warning, fontSize: 20, fontWeight: '800' }}>{value}</Text>
      <Txt muted style={{ fontSize: 12 }}>{sub}</Txt>
    </View>
  );
}

/** Resum d'un mes, amb fletxes per a anar als anteriors. */
function MonthCard() {
  const c = useColors();
  const { state } = useStore();
  const [offset, setOffset] = useState(0);
  const [base] = useState(() => new Date());
  const d = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  const events = recordEvents(state.workouts, getExercise);
  const m = monthSummary(state, d.getFullYear(), d.getMonth(), events);
  const delta = (v: { start: number; end: number } | null, unit: string) => {
    if (!v) return null;
    const diff = Math.round((v.end - v.start) * 10) / 10;
    return `${diff > 0 ? '+' : ''}${String(diff).replace('.', ',')} ${unit} (${String(v.start).replace('.', ',')} → ${String(v.end).replace('.', ',')})`;
  };
  const empty = m.sessions === 0 && m.activities.count === 0 && !m.weight && !m.waist;
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <Button small variant="secondary" title="‹" onPress={() => setOffset((o) => o - 1)} />
        <H2>
          Resum de {MONTHS[d.getMonth()].toLowerCase()}
          {d.getFullYear() !== base.getFullYear() ? ` ${d.getFullYear()}` : ''}
        </H2>
        <Button small variant="secondary" title="›" disabled={offset >= 0} onPress={() => setOffset((o) => Math.min(0, o + 1))} />
      </Row>
      {empty ? (
        <Txt muted>No hi ha res apuntat este mes.</Txt>
      ) : (
        <>
          <Row>
            <MiniStat label="Sessions" value={String(m.sessions)} sub={m.prevSessions ? `${m.prevSessions} el mes anterior` : undefined} />
            <MiniStat label="Kg moguts" value={fmtNum(m.volumeKg)} sub={`${m.sets} sèries`} />
            <MiniStat label="Rècords" value={String(m.records.length)} sub={m.activeMinutes ? `${Math.round(m.activeMinutes / 60)} h entrenant` : undefined} />
          </Row>
          {m.weight && <Txt style={{ fontSize: 14 }}>⚖️ Pes: {delta(m.weight, 'kg')}</Txt>}
          {m.waist && <Txt style={{ fontSize: 14 }}>📏 Cintura: {delta(m.waist, 'cm')}</Txt>}
          {m.activities.count > 0 && (
            <Txt style={{ fontSize: 14 }}>
              🏃 Altres activitats: {m.activities.count} · {Math.round(m.activities.minutes)} min
              {m.activities.km > 0 ? ` · ${String(Math.round(m.activities.km * 10) / 10).replace('.', ',')} km` : ''}
            </Txt>
          )}
          {m.records.slice(-5).map((r, i) => (
            <Txt key={i} muted style={{ fontSize: 13 }}>
              🏆 {getExercise(r.exerciseId)?.name ?? r.exerciseId}: {r.text}
            </Txt>
          ))}
          {m.records.length > 5 && (
            <Pressable accessibilityRole="button" onPress={() => router.push('/records')}>
              <Txt style={{ color: c.accent, fontSize: 13 }}>i {m.records.length - 5} més ›</Txt>
            </Pressable>
          )}
        </>
      )}
    </Card>
  );
}

function MiniStat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  const c = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: c.input, borderRadius: 10, padding: 8 }}>
      <Txt muted style={{ fontSize: 11 }}>{label}</Txt>
      <Txt style={{ fontSize: 20, fontWeight: '800' }}>{value}</Txt>
      {sub && <Txt muted style={{ fontSize: 11 }}>{sub}</Txt>}
    </View>
  );
}
