// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { BackupReminder } from '@/components/backup';
import { CheckinCard } from '@/components/checkin-card';
import { WhatsNew } from '@/components/whats-new';
import { WalkCard } from '@/components/walk-card';
import { ExerciseThumb } from '@/components/exercise-image';
import { Button, Card, H1, H2, Label, Notice, Row, Screen, Toggle, Txt } from '@/components/ui';
import { Spacing, useColors } from '@/constants/theme';
import { catalog, getBaseDays, getDays, getDay, getExercise, getPlace, muscleOf, type DayKey } from '@/data/plan';
import { expressSession, extraSession, joinCa, SHORT } from '@/logic/extra';
import { mondayKey } from '@/logic/stats';
import { planRestOfWeek } from '@/logic/week';
import { planTodayInfo } from '@/data/today';
import { activityType } from '@/data/activities';
import { fmtMinutes } from '@/logic/time';
import { BLOCK_META, blockFinished, blockKind, deloadAdvice, isDeloadWeek, weekInfo } from '@/logic/blocks';
import { confirm } from '@/logic/confirm';
import { useDayName, useStore } from '@/data/store';
import { currentReview, waistDue } from '@/logic/body';
import { effectiveBlockWeek, formatDate, localDateKey, weekdayName } from '@/logic/dates';
import { monthlyDue } from '@/logic/monthly';
import { measureDayOf } from '@/logic/checkin';
import { lastLogs, suggestFor } from '@/logic/progression';
import { dayAfter, isTrainingDay, nextDayKey, workoutsThisWeek } from '@/logic/schedule';

export default function Home() {
  const c = useColors();
  const { ready, state, startWorkout, startNextBlock, setWeekDays, setPlace, trial, startTrial, setPlaceSwap, noteSwap } = useStore();
  const dayName = useDayName();
  const today = new Date();
  const todayKey = localDateKey(today);
  const goalDays = Math.max(1, state.settings.trainingWeekdays.length);
  const bw = state.startDate
    ? effectiveBlockWeek(state.startDate, todayKey, state.workouts.map((w) => w.finishedAt), goalDays)
    : { week: 1, lost: 0 };
  const week = bw.week;
  const info = weekInfo(week, state.block);
  const next = nextDayKey(state.workouts);
  const trainingToday = isTrainingDay(state.settings.trainingWeekdays, today);
  const goal = Math.max(1, state.settings.trainingWeekdays.length);

  const [picked, setPicked] = useState<DayKey | null>(null);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [deloadChoice, setDeload] = useState<boolean | null>(null);
  const [extraOpen, setExtraOpen] = useState(false);
  const [showSession, setShowSession] = useState(false);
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
  const lastAll = [...state.workouts].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))[0];
  const gapDays = lastAll ? Math.floor((today.getTime() - new Date(lastAll.finishedAt).getTime()) / 86_400_000) : 0;
  const last = [...state.workouts].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))[0];
  const lastPlan = [...state.workouts].filter((w) => !w.extra).sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))[0];
  const trainedToday = last && localDateKey(new Date(last.finishedAt)) === todayKey;
  const weighedToday = state.body.some((b) => b.date === todayKey && b.weight != null);
  // Amb mesures setmanals, la cintura ja es demana cada setmana (CheckinCard)
  const waist = measureDayOf(state.settings) == null ? waistDue(state, todayKey) : null;
  const review = currentReview(state, todayKey);
  const reviewPending = review && !('pending' in review) && !review.done ? review : null;

  // Setmana redissenyada: si esta setmana vas més o menys dies dels del pla
  const monday = mondayKey(today);
  const planDays = getDays().length;
  const weekDays = state.weekOverride?.week === monday ? state.weekOverride.days : null;
  const weekDone = state.workouts.filter((w) => localDateKey(new Date(w.finishedAt)) >= monday);
  const weekPlan = weekDays != null && weekDays !== planDays ? planRestOfWeek(getDays(), weekDone, weekDays, muscleOf) : null;
  const adapted = weekPlan?.sessions[0] ?? null;
  const weekGoal = weekDays ?? goal;
  const listEx = adapted ? adapted.exercises : day.exercises;
  const today_ = planTodayInfo(listEx, { quick: false, deload, minutes }, state);
  const plannedOf = new Map(today_.items.map((it) => [it.ex.id, it]));

  const start = () => {
    if (adapted) {
      startWorkout(next, {
        quick: false,
        deload,
        minutes,
        exercises: adapted.exercises,
        adapted: `Setmana de ${weekDays} dies · sessió ${weekPlan!.doneSessions + 1} de ${weekDays}`,
      });
      router.push('/entrenament');
      return;
    }
    startWorkout(dayKey, { quick: false, deload, minutes });
    router.push('/entrenament');
  };

  // Inici simplificat: un dia d'entrenament, dalt el botó amb el lloc i la setmana; el detall de la sessió, plegat
  const simple = state.settings.simpleHome !== false;
  const simpleToday = simple && !state.active && trainingToday && !trainedToday;
  // Dia de descans o ja entrenat: el pròxim entrenament, plegat
  const simpleRest = simple && !state.active && (!trainingToday || !!trainedToday);

  // Canvis «només hui» que ja has repetit: es proposa fer-los sempre en este lloc
  const curPlace = state.places.find((x) => x.id === state.placeId);
  const baseIds = new Set(getBaseDays().flatMap((d) => d.exercises.map((e) => e.id)));
  const repeatSwap =
    Object.entries(state.swapLog ?? {})
      .map(([k, n]) => {
        const [pl, rest] = k.split('|');
        const [from, to] = rest.split('>');
        return { pl, from, to, n, place: curPlace?.name ?? '' };
      })
      .find((x) => x.pl === state.placeId && x.n >= 2 && baseIds.has(x.from) && curPlace?.swaps[x.from] !== x.to) ?? null;

  // Un dia que no tocava: sessió alternativa que no compta en la rotació
  const extra = extraSession({ workouts: state.workouts, days: getDays(), all: catalog(), place: getPlace(), muscleOf });
  const extraTime = planTodayInfo(extra.exercises, { quick: false, deload, minutes: null }, state).estimateSec;
  const express = expressSession({ all: catalog(), place: getPlace(), muscleOf, workouts: state.workouts });
  const expressTime = planTodayInfo(express.exercises, { quick: false, deload, minutes: null }, state).estimateSec;
  const startExpress = () => {
    startWorkout(next, { quick: false, deload, exercises: express.exercises, extra: express.label });
    router.push('/entrenament');
  };
  const startExtra = () => {
    startWorkout(next, { quick: false, deload, exercises: extra.exercises, extra: extra.label });
    router.push('/entrenament');
  };

  return (
    <Screen>
      <View style={{ gap: 2 }}>
        <Txt muted style={{ textTransform: 'capitalize' }}>{weekdayName(today)}</Txt>
        <H1>{trainedToday ? 'Entrenament fet! 💪' : trainingToday ? 'Hui toca entrenar' : 'Hui no és dia de gimnàs'}</H1>
        {!trainedToday && !trainingToday && (
          <Txt muted>Però si et ve de gust, pots entrenar igualment. Els teus dies es canvien en Ajustos.</Txt>
        )}
      </View>

      {/* Dia d'entrenament: el botó principal, dalt de tot (el detall i les opcions, més avall) */}
      {!state.active && trainingToday && !trainedToday && (
        <Card style={{ borderColor: c.accent, borderWidth: 1.5 }}>
          {simple && state.places.length > 1 && (
            <Row style={{ flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
              {state.places.map((pl) => (
                <Toggle key={pl.id} label={`${pl.emoji} ${pl.name}`} value={state.placeId === pl.id} onChange={() => setPlace(pl.id)} />
              ))}
            </Row>
          )}
          <Button title={adapted ? '▶ Començar la sessió d’hui' : `▶ Començar: ${dayName(dayKey)}`} onPress={start} style={{ minHeight: 60 }} />
          <Txt muted style={{ fontSize: 13, textAlign: 'center' }}>
            {`${today_.items.filter((it) => !('dropped' in it && it.dropped)).length} exercicis · uns ${fmtMinutes(today_.estimateSec)}${curPlace && !simple ? ` · ${curPlace.emoji} ${curPlace.name}` : ''}${simple ? ` · ${info.goal.toLowerCase()} (RIR ${info.rir})` : '. Lloc, temps i exercicis, més avall.'}`}
          </Txt>
          {simple && (
            <Txt muted style={{ fontSize: 13 }} numberOfLines={3}>
              {today_.items.filter((it) => !('dropped' in it && it.dropped)).map((it) => `${it.ex.from ? '⇄ ' : ''}${it.ex.name}`).join(' · ')}
            </Txt>
          )}
          {simple && listEx.some((e) => e.from) && (
            <Txt muted style={{ fontSize: 12 }}>
              {`⇄ Amb el material d’ací, ${listEx.filter((e) => e.from).length === 1 ? 'canvia 1 exercici' : `canvien ${listEx.filter((e) => e.from).length} exercicis`} pels que treballen els mateixos músculs.`}
            </Txt>
          )}
          {simple && repeatSwap && (
            <>
              <Notice tone="keep">
                {`🔁 Ja has canviat «${getExercise(repeatSwap.from)?.name ?? repeatSwap.from}» per «${getExercise(repeatSwap.to)?.name ?? repeatSwap.to}» ${repeatSwap.n} vegades${state.places.length > 1 ? ` a ${repeatSwap.place}` : ''}. Vols fer-ho sempre?`}
              </Notice>
              <Row>
                <Button small title="Sí, sempre" onPress={() => setPlaceSwap(state.placeId, repeatSwap.from, repeatSwap.to)} />
                <Button small variant="ghost" title="No, només quan jo vulga" onPress={() => noteSwap(state.placeId, repeatSwap.from, repeatSwap.to, true)} />
              </Row>
            </>
          )}
          {simple && (
            <Row style={{ flexWrap: 'wrap' }}>
              <Txt muted>Aquesta setmana:</Txt>
              {Array.from({ length: weekGoal }, (_, i) => (
                <View key={i} style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: i < done ? c.success : c.input }} />
              ))}
              <Txt muted>{`${done}/${weekGoal}`}</Txt>
            </Row>
          )}
          {simple && (
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showSession }} onPress={() => setShowSession((v) => !v)} style={{ paddingVertical: 4 }}>
              <Txt style={{ color: c.accent, fontWeight: '600', textAlign: 'center' }}>
                {showSession ? '▾ Amagar els detalls' : '▸ Veure i ajustar: exercicis, dia, temps, descàrrega'}
              </Txt>
            </Pressable>
          )}
        </Card>
      )}

      {!state.active && !trainingToday && !trainedToday && (
        <Card>
          <Label>T’apetix moure’t hui?</Label>
          <Row>
            <Button style={{ flex: 1 }} title="🏋️ Gimnàs" variant={extraOpen ? 'primary' : 'secondary'} onPress={() => setExtraOpen((v) => !v)} />
            <Button style={{ flex: 1 }} variant="secondary" title="🏃 Altres" onPress={() => router.push('/activitats')} />
          </Row>
          {extraOpen && (
            <View style={{ gap: Spacing.sm }}>
              {simple && state.places.length > 1 && (
                <Row style={{ flexWrap: 'wrap', gap: 6 }}>
                  <Txt muted>On?</Txt>
                  {state.places.map((pl) => (
                    <Toggle key={pl.id} label={`${pl.emoji} ${pl.name}`} value={state.placeId === pl.id} onChange={() => setPlace(pl.id)} />
                  ))}
                </Row>
              )}
              <View style={{ gap: 4, padding: Spacing.sm, borderRadius: 12, backgroundColor: c.input }}>
                <Txt style={{ fontWeight: '700' }}>⏩ Avançar la sessió que toca</Txt>
                <Txt muted style={{ fontSize: 13 }}>
                  {`Fas hui el ${dayName(next)} i tot el calendari es desplaça: el pròxim dia de gimnàs et tocarà el ${dayName(dayAfter(next))}.`}
                </Txt>
                <Button small title={adapted ? 'Avançar la sessió d’esta setmana' : `Començar: ${dayName(next)}`} onPress={start} />
              </View>
              <View style={{ gap: 4, padding: Spacing.sm, borderRadius: 12, backgroundColor: c.input }}>
                <Txt style={{ fontWeight: '700' }}>✨ Sessió extra diferent</Txt>
                <Txt>{extra.label.replace('Extra: ', 'Treballa ')}</Txt>
                <Txt muted style={{ fontSize: 13 }}>
                  {extra.exercises.map((e) => `• ${e.name} · ${e.sets} × ${e.repMin}–${e.repMax}${e.kind === 'time' ? ' s' : ''}`).join('\n')}
                </Txt>
                <Txt muted style={{ fontSize: 13 }}>
                  {`Ve del que menys has fet esta setmana${extra.tired.length ? `, i deixa descansar ${joinCa(extra.tired.map((m) => SHORT[m]))}, que vas treballar fa poc` : ''}. Uns ${fmtMinutes(extraTime)}. No mou el calendari: el pròxim dia de gimnàs continuarà tocant el ${dayName(next)}.`}
                </Txt>
                <Button small title="Començar la sessió extra" onPress={startExtra} />
              </View>
              <ExpressBox names={express.exercises.map((e) => e.name)} time={expressTime} next={dayName(next)} onStart={startExpress} />
            </View>
          )}
        </Card>
      )}

      {state.activeActivity && (
        <Pressable accessibilityRole="button" onPress={() => router.push('/activitats')}>
          <Notice tone="up">
            {`${activityType(state.activityTypes, state.activeActivity.typeId).emoji} ${activityType(state.activityTypes, state.activeActivity.typeId).name} ${state.activeActivity.endedAt ? 'acabada · toca per a posar els km i guardar-la' : state.activeActivity.pausedAt ? 'en pausa · toca per a continuar o acabar-la' : 'en marxa · toca per a acabar-la'}`}
          </Notice>
        </Pressable>
      )}
      <WhatsNew />
      {!state.active && <BackupReminder />}
      {!state.active && monthlyDue(state, todayKey) && (
        <Pressable accessibilityRole="button" onPress={() => router.push('/revisio')}>
          <Notice tone="first">📋 Toca la revisió del mes: cintura, força, fotos i què ajustar. Toca ací (2 min).</Notice>
        </Pressable>
      )}

      {state.active && (
        <Card style={{ borderColor: c.accent, borderWidth: 1.5 }}>
          <H2>Tens un entrenament a mitges</H2>
          <Txt muted>{state.active.extra ?? dayName(state.active.dayKey)} · començat {formatDate(state.active.startedAt)}</Txt>
          <Button title="Continuar entrenament" onPress={() => router.push('/entrenament')} />
        </Card>
      )}

      <CheckinCard today={todayKey} />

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

      {(!simpleToday ||
        (state.block === 1 && week > 4 && week < 7) ||
        info.deload ||
        gapDays >= 8 ||
        (!info.deload && advice.suggest && !finished && week >= 3) ||
        finished) && (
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
        {gapDays >= 8 && (
          <Notice tone="keep">
            {`Fa ${gapDays} dies que no entrenes. No passa res: ${gapDays >= 15 ? 'hui els pesos proposats baixen una mica per a tornar sense risc, i en 1–3 sessions recuperaràs on estaves.' : 'continua on ho deixares, amb el següent dia de la rotació.'}`}
          </Notice>
        )}
        {bw.lost > 0 && (
          <Txt muted style={{ fontSize: 12 }}>
            {`${bw.lost} ${bw.lost === 1 ? 'setmana amb poques sessions no ha comptat' : 'setmanes amb poques sessions no han comptat'}: el bloc avança només amb les setmanes entrenades.`}
          </Txt>
        )}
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
          {Array.from({ length: weekGoal }, (_, i) => (
            <View key={i} style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: i < done ? c.success : c.input }} />
          ))}
          <Txt muted>
            {done}/{weekGoal}
          </Txt>
        </Row>
      </Card>
      )}

      {simpleRest && (
        <Button small variant="ghost" title={showSession ? '▾ Amagar el pròxim entrenament' : `▸ Veure el pròxim entrenament (${dayName(next)})`} onPress={() => setShowSession((v) => !v)} />
      )}
      {!state.active && (!(simpleToday || simpleRest) || showSession) && (
        <Card>
          {state.places.length > 1 && !simpleToday && (
            <>
              <Label>On entrenes hui?</Label>
              <Row style={{ flexWrap: 'wrap', gap: 6 }}>
                {state.places.map((pl) => (
                  <Toggle key={pl.id} label={`${pl.emoji} ${pl.name}`} value={state.placeId === pl.id} onChange={() => setPlace(pl.id)} />
                ))}
              </Row>
              <Button small variant="ghost" title="🧰 Material i exercicis de cada lloc ›" onPress={() => router.push('/llocs')} />
              {listEx.some((e) => e.from) && (
                <Txt muted style={{ fontSize: 13 }}>
                  {`⇄ Amb el material d’ací, ${listEx.filter((e) => e.from).length === 1 ? 'canvia 1 exercici' : `canvien ${listEx.filter((e) => e.from).length} exercicis`} pels que treballen els mateixos músculs.`}
                </Txt>
              )}
            </>
          )}
          {repeatSwap && !simpleToday && (
            <Notice tone="keep">
              {`🔁 Ja has canviat «${getExercise(repeatSwap.from)?.name ?? repeatSwap.from}» per «${getExercise(repeatSwap.to)?.name ?? repeatSwap.to}» ${repeatSwap.n} vegades${state.places.length > 1 ? ` a ${repeatSwap.place}` : ''}. Vols fer-ho sempre?`}
            </Notice>
          )}
          {repeatSwap && !simpleToday && (
            <Row>
              <Button small title="Sí, sempre" onPress={() => setPlaceSwap(state.placeId, repeatSwap.from, repeatSwap.to)} />
              <Button small variant="ghost" title="No, només quan jo vulga" onPress={() => noteSwap(state.placeId, repeatSwap.from, repeatSwap.to, true)} />
            </Row>
          )}
          <Label>Esta setmana vaig</Label>
          <Row style={{ flexWrap: 'wrap', gap: 6 }}>
            {[2, 3, 4, 5].map((n) => (
              <Toggle
                key={n}
                label={`${n} dies`}
                value={(weekDays ?? planDays) === n}
                onChange={() => setWeekDays(monday, n === planDays ? null : n)}
              />
            ))}
          </Row>
          {weekPlan && (
            <Notice tone={weekPlan.sessions.length ? 'keep' : 'up'}>
              {weekPlan.sessions.length
                ? [
                    `Setmana de ${weekDays} dies en lloc de ${planDays}. Ja n’has fet ${weekPlan.doneSessions}; el que queda s’ha repartit en ${weekPlan.sessions.length} ${weekPlan.sessions.length === 1 ? 'sessió' : 'sessions'}, prioritzant els exercicis principals i els músculs que encara no has treballat:`,
                    ...weekPlan.sessions.map((ss, i) => `• ${i === 0 ? 'Hui' : `Sessió ${i + 1}`}: ${ss.muscles.join(', ').toLowerCase()}`),
                    ...(weekPlan.leftOut.length || weekPlan.leftOutAccessories
                      ? [
                          `No caben esta setmana: ${[...weekPlan.leftOut, ...(weekPlan.leftOutAccessories ? [`${weekPlan.leftOutAccessories} ${weekPlan.leftOutAccessories === 1 ? 'accessori' : 'accessoris'}`] : [])].join(', ')}.`,
                        ]
                      : []),
                    'La setmana que ve torna el pla normal.',
                  ].join('\n')
                : `Ja has fet els ${weekDays} entrenaments d’esta setmana. 💪 Si vols fer-ne un altre, tria «${planDays} dies».`}
            </Notice>
          )}
          {!adapted && <Label>Pròxim entrenament</Label>}
          {!adapted && (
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
          )}
          {!adapted && dayKey === next && lastPlan && (
            <Txt muted>Et toca el {dayName(next)} perquè l’últim que vas fer va ser el {dayName(lastPlan.dayKey)}.</Txt>
          )}

          <Txt muted style={{ fontSize: 12, marginTop: Spacing.xs }}>Toca un exercici per a veure com es fa.</Txt>
          <View style={{ gap: 6 }}>
            {listEx.map((ex, i) => {
              const s = suggestFor(ex, lastLogs(state.workouts, ex.id));
              const plan = plannedOf.get(ex.id);
              const out = !!plan?.dropped;
              const sets = plan && !out ? plan.sets : ex.sets;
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
                    <Txt numberOfLines={1} style={out ? { textDecorationLine: 'line-through', opacity: 0.55 } : undefined}>
                      {ex.from ? '⇄ ' : ''}
                      {ex.name}
                    </Txt>
                    <Txt muted style={{ fontSize: 13 }}>
                      {out ? 'no cap en el temps · ' : ''}
                      {sets} × {ex.repMin}–{ex.repMax}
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

          {!adapted && (
            <Button small variant="ghost" title="⇄ Canviar algun exercici d’este dia" onPress={() => router.push({ pathname: '/editar-pla', params: { dia: dayKey } })} />
          )}

          <Label>Quant de temps tens?</Label>
          <Row style={{ flexWrap: 'wrap' }}>
            {([null, 60, 45, 30] as const).map((m) => (
              <Toggle key={String(m)} label={m == null ? 'Tot el pla' : `${m} min`} value={minutes === m} onChange={() => setMinutes(m)} />
            ))}
          </Row>
          <Txt muted style={{ fontSize: 13 }}>
            Durada estimada: {fmtMinutes(today_.estimateSec)}
            {state.workouts.some((w) => w.activeSec) ? ' (al teu ritme)' : ''}.
            {minutes != null && today_.changes.length === 0 ? ' Hi cap tot el pla.' : ''}
          </Txt>
          {minutes != null && today_.changes.length > 0 && (
            <Notice tone="keep">
              {`Per a acabar en ${minutes} min es retalla el final i es mantenen els exercicis principals:\n`}
              {today_.changes.map((ch) => `• ${ch}`).join('\n')}
              {today_.fits ? '' : '\nTot i així anirà just: descansa el mínim.'}
            </Notice>
          )}
          {minutes === 30 && (
            <ExpressBox names={express.exercises.map((e) => e.name)} time={expressTime} next={dayName(next)} onStart={startExpress} />
          )}
          <Row style={{ flexWrap: 'wrap', marginTop: Spacing.xs }}>
            <Toggle label="Descàrrega" value={deload} onChange={setDeload} />
          </Row>
          <Button title={adapted ? 'Començar la sessió d’hui' : `Començar: ${dayName(dayKey)}`} onPress={start} />
        </Card>
      )}

      {!state.active && <WalkCard />}
      {!state.active && !trainingToday && !trainedToday && (
        <Button variant="secondary" title="🧘 Dia de descans: mobilitat de 10 min" onPress={() => router.push('/mobilitat')} />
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

      <Row>
        <Button style={{ flex: 1 }} variant="secondary" title="🗺️ El teu camí" onPress={() => router.push('/cami')} />
        <Button style={{ flex: 1 }} variant="secondary" title="📋 Revisió del mes" onPress={() => router.push('/revisio')} />
      </Row>
      <Row>
        <Button style={{ flex: 1 }} variant="secondary" title="🏃 Altra activitat" onPress={() => router.push('/activitats')} />
      </Row>
      <Row>
        <Button style={{ flex: 1 }} variant="secondary" title="🎯 Objectius" onPress={() => router.push('/objectius')} />
        <Button style={{ flex: 1 }} variant="secondary" title="🧘 Mobilitat" onPress={() => router.push('/mobilitat')} />
      </Row>
      {!state.active && !trial && (
        <Button small variant="ghost" title="🧪 Fer una prova sense guardar" onPress={startTrial} />
      )}

      {last && (
        <Txt muted style={{ textAlign: 'center', fontSize: 13 }}>
          Últim entrenament: {last.extra ?? dayName(last.dayKey)}, {formatDate(last.finishedAt)} · {state.workouts.length} en total
        </Txt>
      )}
      <BuildStamp />
    </Screen>
  );
}

/** Sessió exprés de 20–25 min (fora de la rotació). */
function ExpressBox({ names, time, next, onStart }: { names: string[]; time: number; next: string; onStart: () => void }) {
  const c = useColors();
  return (
    <View style={{ gap: 4, padding: Spacing.sm, borderRadius: 12, backgroundColor: c.input }}>
      <Txt style={{ fontWeight: '700' }}>⚡ Sessió exprés (uns {fmtMinutes(time)})</Txt>
      <Txt muted style={{ fontSize: 13 }}>
        {`Cos sencer en circuit: 2 sèries de cada, per parelles i amb descansos curts, amb el material d’on estàs.\n${names.map((n) => `• ${n}`).join('\n')}\nNo mou el calendari: el pròxim dia continuarà tocant el ${next}.`}
      </Txt>
      <Button small variant="secondary" title="⚡ Començar l’exprés" onPress={onStart} />
    </View>
  );
}

/**
 * Quan es va publicar la versió que tens i, si n'hi ha una de més nova al servidor, un botó per a posar-la
 * (sense tocar les dades: esborra els fitxers de l'app i la torna a carregar).
 */
function BuildStamp() {
  const g = globalThis as { __gymBuilt?: number; __gymVersion?: string; __gymRepair?: () => void; location?: Location };
  const [check, setCheck] = useState<'?' | 'ok' | 'new'>('?');
  const newer = check === 'new';
  useEffect(() => {
    if (!g.__gymVersion || typeof fetch === 'undefined') return;
    const base = g.location?.pathname.startsWith('/gym') ? '/gym/' : '/';
    fetch(`${base}sw.js`, { cache: 'no-store' })
      .then((r) => r.text())
      .then((t) => {
        const v = t.match(/VERSION = "([^"]+)"/)?.[1];
        if (v) setCheck(v !== g.__gymVersion ? 'new' : 'ok');
      })
      .catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!g.__gymBuilt) return null;
  const d = new Date(g.__gymBuilt);
  const two = (n: number) => String(n).padStart(2, '0');
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      {newer && <Button small title="Hi ha una versió nova · Actualitzar" onPress={() => g.__gymRepair?.()} />}
      <Txt muted style={{ textAlign: 'center', fontSize: 11, opacity: 0.7 }}>
        {`Versió publicada el ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} a les ${two(d.getHours())}:${two(d.getMinutes())}${check === 'ok' ? ' · és l’última' : ''}`}
      </Txt>
    </View>
  );
}
