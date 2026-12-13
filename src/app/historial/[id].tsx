// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { CARDIO_AFTER, isLegDay } from '@/logic/cardio';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button, Card, H1, H2, Label, Notice, Row, Screen, Toggle, Txt } from '@/components/ui';
import { compareTargets } from '@/logic/compare';
import { BackupAfterWorkout } from '@/components/backup';
import { getExercise, muscleOf } from '@/data/plan';
import { KNEE_OPTIONS, loadsKnee } from '@/logic/knee';
import { useDayName, useStore } from '@/data/store';
import { formatDate, workoutDuration } from '@/logic/dates';
import { confirm } from '@/logic/confirm';
import { fmtKg, fmtNum, fmtSeconds } from '@/logic/format';
import { bestE1rm, findRecords, formatSets, lastLogs, suggestFor, volume, effectiveSets, workSets } from '@/logic/progression';
import { loadCap } from '@/data/today';

export default function Sessio() {
  const { id, nou } = useLocalSearchParams<{ id: string; nou?: string }>();
  const { state, deleteWorkout, rateKnee } = useStore();
  const dayName = useDayName();
  const w = state.workouts.find((x) => x.id === id);
  const [cmpPick, setCmpPick] = useState<'prev' | 'month' | null>(null);

  if (!w) {
    return (
      <Screen>
        <Txt>No s’ha trobat esta sessió.</Txt>
        <Button title="Tornar a l’inici" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const before = state.workouts.filter((x) => x.finishedAt < w.finishedAt);
  const records = findRecords(w, before);
  const sets = w.exercises.reduce((n, e) => n + effectiveSets(e.sets).length, 0);
  const vol = w.exercises.reduce((n, e) => n + volume(effectiveSets(e.sets)), 0);

  // Comparació amb la mateixa sessió d'abans (l'anterior o la de fa unes 4 setmanes)
  const targets = compareTargets(w, state.workouts);
  const cmpKind = cmpPick ?? (targets.month ? 'month' : 'prev');
  const cmp = cmpKind === 'month' ? targets.month : targets.prev;
  const cmpVol = cmp ? cmp.exercises.reduce((n, e) => n + volume(effectiveSets(e.sets)), 0) : 0;
  const pct = (a: number, b: number) => (b > 0 ? Math.round(((a - b) / b) * 100) : null);
  const sign = (n: number) => (n > 0 ? `+${n}` : String(n));

  const remove = () =>
    confirm('Esborrar sessió', 'Esta sessió desapareixerà de l’historial.', 'Esborrar', () => {
      deleteWorkout(w.id);
      router.back();
    });

  return (
    <>
      <Stack.Screen options={{ title: nou ? 'Entrenament guardat' : w.extra ?? (w.adapted ? 'Sessió adaptada' : dayName(w.dayKey)) }} />
      <Screen>
        {nou && <H1>Bona feina! 💪</H1>}
        <Card>
          <Label>{w.extra ?? w.adapted ?? dayName(w.dayKey)} · Setmana {w.week}</Label>
          <Txt style={{ textTransform: 'capitalize' }}>{formatDate(w.finishedAt)}</Txt>
          <Txt muted>
            ⏱ {workoutDuration(w)} · {sets} sèries · {fmtNum(Math.round(vol))} kg de volum
          </Txt>
          {(w.quick || w.deload) && (
            <Txt muted style={{ fontSize: 13 }}>
              {[w.quick && 'Mode pressa', w.deload && 'Descàrrega'].filter(Boolean).join(' · ')}
            </Txt>
          )}
        </Card>

        {cmp && (
          <Card>
            <H2>Comparat amb abans</H2>
            {targets.month && targets.prev && targets.month.id !== targets.prev.id && (
              <Row style={{ flexWrap: 'wrap', gap: 6 }}>
                <Toggle label="L’anterior" value={cmpKind === 'prev'} onChange={() => setCmpPick('prev')} />
                <Toggle label="Fa ~4 setmanes" value={cmpKind === 'month'} onChange={() => setCmpPick('month')} />
              </Row>
            )}
            <Txt muted style={{ fontSize: 13, textTransform: 'capitalize' }}>{formatDate(cmp.finishedAt)}</Txt>
            {(() => {
              const p = pct(vol, cmpVol);
              return p != null ? (
                <Notice tone={p >= 0 ? 'up' : 'keep'}>{`Volum total: ${fmtNum(Math.round(vol))} kg (${sign(p)} %)`}</Notice>
              ) : null;
            })()}
            {w.exercises.map((log) => {
              const ex = getExercise(log.exerciseId);
              const old = cmp.exercises.find((e) => e.exerciseId === log.exerciseId);
              if (!ex || !old || ex.kind !== 'reps') return null;
              const a = bestE1rm(workSets(log.sets));
              const b = bestE1rm(workSets(old.sets));
              const p = pct(a, b);
              if (p == null || a === 0) return null;
              return (
                <Txt key={log.exerciseId} style={{ fontSize: 14 }}>
                  {p > 0 ? '⬆︎' : p < 0 ? '⬇︎' : '＝'} {ex.name}: {formatSets(ex, workSets(old.sets))} → {formatSets(ex, workSets(log.sets))}
                  {p !== 0 ? ` (${sign(p)} %)` : ''}
                </Txt>
              );
            })}
            <Txt muted style={{ fontSize: 12 }}>El percentatge compara la força estimada (1RM) de la millor sèrie.</Txt>
          </Card>
        )}

        {records.length > 0 && (
          <Card>
            <H2>🏆 Rècords nous</H2>
            {records.map((r) => (
              <Notice key={r.exerciseId} tone="up">
                {getExercise(r.exerciseId)?.name}: 1RM estimat {fmtKg(Math.round(r.value * 10) / 10)} (abans{' '}
                {fmtKg(Math.round(r.previous * 10) / 10)})
              </Notice>
            ))}
          </Card>
        )}

        {w.exercises.map((log) => {
          const ex = getExercise(log.exerciseId);
          if (!ex) return null;
          const e1 = bestE1rm(workSets(log.sets));
          return (
            <Card key={log.exerciseId}>
              <H2>{ex.name}</H2>
              {log.sets.length > 0 ? (
                <Txt>{formatSets(ex, log.sets, true)}</Txt>
              ) : (
                <Txt muted>{log.skipped ? '⏭ Saltat' : 'Sense sèries registrades'}</Txt>
              )}
              <Row style={{ flexWrap: 'wrap' }}>
                {ex.kind === 'reps' && volume(effectiveSets(log.sets)) > 0 && (
                  <Txt muted style={{ fontSize: 13 }}>Volum {fmtNum(Math.round(volume(effectiveSets(log.sets))))} kg</Txt>
                )}
                {e1 > 0 && ex.kind === 'reps' && (
                  <Txt muted style={{ fontSize: 13 }}>· 1RM estimat {fmtKg(Math.round(e1 * 10) / 10)}</Txt>
                )}
              </Row>
              {log.durationSec != null && <Txt muted style={{ fontSize: 13 }}>⏱ {fmtSeconds(log.durationSec)} min en l’exercici</Txt>}
              {log.pain && <Notice tone="warn">⚠︎ Molèstia marcada</Notice>}
              {nou && log.sets.length > 0 && (() => {
                // Què et proposarà la pròxima vegada (ja amb esta sessió comptada)
                const sg = suggestFor(ex, lastLogs(state.workouts, ex.id));
                if (sg.weight == null || ex.kind === 'time') return null;
                const cap = loadCap(ex);
                const kg = cap != null ? Math.min(sg.weight, cap) : sg.weight;
                const unit = ex.load === 'manuelles' ? ' per mà' : '';
                return (
                  <Txt style={{ fontSize: 14, fontWeight: '700' }}>
                    {sg.tone === 'up' && (cap == null || sg.weight <= cap)
                      ? `⬆︎ La pròxima: ${fmtNum(kg)} kg${unit}`
                      : sg.tone === 'warn'
                        ? `La pròxima: ${fmtNum(kg)} kg${unit} (sense forçar)`
                        : `La pròxima: ${fmtNum(kg)} kg${unit}, intentant alguna repetició més`}
                  </Txt>
                );
              })()}
            </Card>
          );
        })}

        {w.notes && (
          <Card>
            <Label>Notes</Label>
            <Txt>{w.notes}</Txt>
          </Card>
        )}

        {nou && state.settings.kneeCare && w.exercises.some((l) => {
          const ex = getExercise(l.exerciseId);
          return !!ex && l.sets.length > 0 && loadsKnee(ex, muscleOf);
        }) && (
          <Card>
            <H2>🦵 Com ha anat el genoll?</H2>
            <Row style={{ flexWrap: 'wrap' }}>
              {KNEE_OPTIONS.map((o) => (
                <Toggle key={o.v} label={o.label} value={w.knee === o.v} onChange={() => rateKnee(w.id, o.v)} />
              ))}
            </Row>
            {w.knee === 2 && <Txt muted style={{ fontSize: 13 }}>Entesos: la pròxima vegada baixarem un 10 % el pes dels exercicis de quàdriceps.</Txt>}
          </Card>
        )}
        {nou && (state.settings.cardio || w.long) && !w.extra && !isLegDay(w.exercises.filter((l) => l.sets.length > 0).map((l) => l.exerciseId), muscleOf) && (
          <Card>
            <Txt>{CARDIO_AFTER}</Txt>
            <Button small variant="secondary" title="Apuntar-lo quan acabes ›" onPress={() => router.push({ pathname: '/activitats', params: { tipus: 'eliptica' } })} />
          </Card>
        )}
        {nou && <BackupAfterWorkout />}
        {nou ? (
          <Button title="Tornar a l’inici" onPress={() => router.dismissTo('/')} />
        ) : (
          <Button title="Esborrar sessió" variant="ghost" onPress={remove} />
        )}
      </Screen>
    </>
  );
}
