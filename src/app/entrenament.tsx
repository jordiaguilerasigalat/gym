// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, Stack } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ExercisePicker } from '@/components/exercise-picker';
import { RestTimer } from '@/components/rest-timer';
import { Button, Card, H2, Label, Row, Screen, Txt } from '@/components/ui';
import { ExerciseCard } from '@/components/workout/exercise-card';
import { dropWeight, NowCard } from '@/components/workout/now-card';
import { PrBanner, RirPrompt } from '@/components/workout/prompts';
import { findCurrent, fmtClock, livePr, targetReps, workIndex, type Pos } from '@/components/workout/session';
import { Spacing, useColors } from '@/constants/theme';
import { COOLDOWN_STEPS, GuidedRoutine, WARMUP_STEPS } from '@/components/guided';
import { getDay, getExercise } from '@/data/plan';
import { rirFor, weekInfo } from '@/logic/blocks';
import { activeSeconds, useDayName, useStore } from '@/data/store';
import type { ActiveWorkout, DraftExercise, DraftSet } from '@/data/types';
import { notificationPermission, notificationsSupported, requestNotifications, unlockAudio, vibrate } from '@/logic/alerts';
import { confirm } from '@/logic/confirm';
import { weightStep } from '@/logic/plates';
import { fmtNum, parseNum } from '@/logic/format';
import { loadCap } from '@/data/today';
import { belowMin, bodyweightTip, lastLogs } from '@/logic/progression';
import { fmtMinutes, paceFactor, remainingSec, restAdjustForRir, restFor, workoutEstimateSec } from '@/logic/time';

const fmtHour = (t: number) => {
  const d = new Date(t);
  return `a les ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const KEEP_AWAKE_TAG = 'entrenament';

type WakeLockSentinel = { release: () => Promise<void> };
type WakeLockNavigator = { wakeLock?: { request: (t: 'screen') => Promise<WakeLockSentinel> } };

/** En el navegador: manté la pantalla encesa amb la Wake Lock API (es perd en canviar d'app, i es torna a demanar). */
function keepScreenOnWeb(): () => void {
  const nav = globalThis.navigator as WakeLockNavigator | undefined;
  const doc = (globalThis as { document?: Document }).document;
  if (!nav?.wakeLock || !doc) return () => {};
  let lock: WakeLockSentinel | null = null;
  let stopped = false;
  const acquire = () => {
    if (stopped || doc.visibilityState !== 'visible') return;
    nav.wakeLock!.request('screen').then((l) => {
      if (stopped) l.release().catch(() => {});
      else lock = l;
    }).catch(() => {});
  };
  doc.addEventListener('visibilitychange', acquire);
  acquire();
  return () => {
    stopped = true;
    doc.removeEventListener('visibilitychange', acquire);
    lock?.release().catch(() => {});
  };
}

export default function Entrenament() {
  const c = useColors();
  const { state, updateActive, finishWorkout, discardActive, addExerciseToActive, swapActiveExercise, undoActive, canUndo, trial, updateSettings } = useStore();
  const [adding, setAdding] = useState(false);
  // En acabar: preguntar si es guarda (i confirmar-ho)
  const [ask, setAsk] = useState<null | 'choose' | 'save' | 'drop'>(null);
  const dayName = useDayName();
  const active = state.active;
  const alerts = state.settings.alerts;
  const [showWarmup, setShowWarmup] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    // Pantalla sempre encesa durant l'entrenament
    const native = Platform.OS !== 'web';
    const stopWeb = native ? null : keepScreenOnWeb();
    if (native) activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(id);
      if (native) deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
      stopWeb?.();
    };
  }, []);

  // En canviar d'exercici, la pantalla torna dalt (on està l'exercici actual)
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const curEx = active ? (findCurrent(active)?.ex ?? null) : null;
  const firstScroll = useRef(true);
  useEffect(() => {
    if (firstScroll.current) {
      firstScroll.current = false;
      return;
    }
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [curEx]);

  if (!active) {
    return (
      <Screen>
        <Txt>No hi ha cap entrenament en marxa.</Txt>
        <Button title="Tornar a l’inici" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const day = getDay(active.dayKey)!;
  const info = weekInfo(active.week, state.block);
  const live = active.exercises.filter((e) => !e.skipped);
  const isWork = (s: DraftSet) => s.kind !== 'warmup';
  const totalSets = live.reduce((n, e) => n + e.sets.filter(isWork).length, 0);
  const doneSets = live.reduce((n, e) => n + e.sets.filter((s) => s.done && isWork(s)).length, 0);
  const current = findCurrent(active);
  const paused = !!active.pausedAt;
  const currentEx = current ? getExercise(active.exercises[current.ex]?.exerciseId) : null;
  const rirNow = rirFor(currentEx, info);
  const elapsed = activeSeconds(active, now);
  // Temps que falta, ajustat al teu ritme de les últimes sessions
  const pace = paceFactor(state.workouts, (w) => workoutEstimateSec(w, getExercise));
  const restLeft = active.rest ? Math.max(0, (active.rest.endsAt - now) / 1000) : 0;
  const left = current ? Math.round(remainingSec(active, getExercise, state.settings.restScale) * pace + restLeft) : 0;

  const updateExercise = (idx: number, fn: (e: DraftExercise) => DraftExercise, undoable?: boolean) =>
    updateActive((a) => ({ ...a, exercises: a.exercises.map((e, i) => (i === idx ? fn(e) : e)) }), undoable);

  const label = (a: ActiveWorkout, pos: Pos | null) => {
    if (!pos) return undefined;
    const ex = getExercise(a.exercises[pos.ex].exerciseId);
    const set = a.exercises[pos.ex].sets[pos.set];
    return ex ? `${ex.name} · ${set?.kind === 'warmup' ? 'escalfament' : `sèrie ${workIndex(a.exercises[pos.ex].sets, pos.set) + 1}`}` : undefined;
  };

  const startSet = (exIdx: number, setIdx: number) => {
    unlockAudio();
    updateActive((a) => ({
      ...a,
      rest: null,
      rirAsk: null,
      pr: null,
      exDone: null,
      pausedAt: null,
      pausedMs: (a.pausedMs ?? 0) + (a.pausedAt ? Date.now() - a.pausedAt : 0),
      exercises: a.exercises.map((e, i) =>
        i === exIdx ? { ...e, sets: e.sets.map((s, j) => (j === setIdx ? { ...s, startedAt: Date.now() } : s)) } : e,
      ),
    }));
  };

  /** Marca una sèrie com a feta, arranca el descans, pregunta l'esforç i mira si és rècord. */
  const completeSet = (exIdx: number, setIdx: number) => {
    unlockAudio();
    const ex = getExercise(active.exercises[exIdx].exerciseId)!;
    const history = lastLogs(state.workouts, ex.id);
    const settings = state.settings;
    let prFound = false;
    updateActive((a) => {
      const t = Date.now();
      const exercises = a.exercises.map((e, i) => {
        if (i !== exIdx) return e;
        const src = e.sets[setIdx];
        const sets = e.sets.map((s, j): DraftSet => {
          if (j === setIdx) {
            let reps = s.reps.trim();
            // En exercicis per temps, el cronòmetre de la sèrie apunta els segons
            if (!reps && ex.kind === 'time' && s.startedAt) reps = String(Math.round((t - s.startedAt) / 1000));
            if (!reps) reps = targetReps(ex, history, e.sets, j);
            const right = e.splitSides ? s.right?.trim() || reps : s.right;
            // Si no arribes al mínim del rang, és que has anat al límit: l'esforç s'apunta sol (0 en recambra)
            const rir = s.rir == null && belowMin(ex, s.kind, reps) ? 0 : s.rir;
            return { ...s, reps, right, rir, done: true, doneAt: t };
          }
          // Copia el pes a les sèries de treball següents que encara estan buides
          if (j > setIdx && !s.done && s.weight.trim() === '' && src.kind !== 'warmup') return { ...s, weight: src.weight };
          return s;
        });
        return { ...e, sets, skipped: false };
      });
      // Si l'exercici triat a mà ja està acabat, es torna a l'ordre del pla
      const focusDone = a.focus != null && exercises[a.focus]?.sets.every((s) => s.done);
      const after = { ...a, exercises, focus: focusDone ? null : a.focus };
      const next = findCurrent(after);
      const done = exercises[exIdx].sets[setIdx];
      // Superserie: entre exercicis del mateix grup no hi ha descans (només en acabar la volta)
      const sameRound = next && next.ex > exIdx && exercises[next.ex].group && exercises[next.ex].group === exercises[exIdx].group;
      const restSec = restFor(ex, done.kind, settings.restScale);
      // La sèrie descendent es fa seguida, sense descans (només el temps de baixar el pes)
      const toDrop = !!next && next.ex === exIdx && exercises[exIdx].sets[next.set]?.kind === 'drop';
      const rest = next && !sameRound && !toDrop ? { endsAt: t + restSec * 1000, total: restSec, label: ex.name, next: label(after, next) } : null;
      const pr = livePr(after, exIdx, setIdx, state.workouts);
      prFound = !!pr;
      // Acaba d'acabar totes les sèries d'este exercici: avís abans de passar al següent
      const finished = exercises[exIdx].sets.every((s) => s.done);
      // L'esforç es pregunta (per defecte) només a l'última sèrie de l'exercici: és la que més diu i estalvia tocs
      const askRir =
        settings.askRir &&
        ex.kind === 'reps' &&
        done.kind !== 'warmup' &&
        done.kind !== 'failure' &&
        done.rir == null &&
        (settings.rirLast === false || finished);
      return { ...after, rest, rirAsk: askRir ? { ex: exIdx, set: setIdx } : null, pr: pr ? { text: pr } : null, exDone: finished ? { ex: exIdx } : null };
    }, true);
    if (prFound && alerts.vibrate) vibrate([80, 60, 80, 60, 200]);
  };

  const undoSet = (exIdx: number, setIdx: number) =>
    updateExercise(
      exIdx,
      (e) => ({
        ...e,
        sets: e.sets.map((s, j) => (j === setIdx ? { ...s, done: false, doneAt: undefined, startedAt: undefined, rir: undefined } : s)),
      }),
      true,
    );

  /** Una sèrie més de l'exercici acabat (amb el mateix pes o pujant), i es queda en ell. */
  const oneMore = (exIdx: number, weight: string) =>
    updateActive(
      (a) => ({
        ...a,
        exDone: null,
        focus: exIdx,
        exercises: a.exercises.map((e, i) => (i === exIdx ? { ...e, skipped: false, sets: [...e.sets, { weight, reps: '', done: false }] } : e)),
      }),
      true,
    );

  const repeatSet = (exIdx: number) =>
    updateExercise(
      exIdx,
      (e) => {
        const lastDone = [...e.sets].reverse().find((s) => s.done && s.kind !== 'warmup') ?? e.sets.at(-1);
        return { ...e, skipped: false, sets: [...e.sets, { weight: lastDone?.weight ?? '', reps: '', done: false }] };
      },
      true,
    );

  /** Afig una sèrie descendent (un 20 % menys de pes) després de la sèrie actual. */
  const addDrop = (exIdx: number, setIdx: number) => {
    const ex = getExercise(active.exercises[exIdx].exerciseId)!;
    updateExercise(
      exIdx,
      (e) => {
        const ref = e.sets[setIdx];
        const drop: DraftSet = { weight: dropWeight(ref.weight, weightStep(ex)), reps: '', done: false, kind: 'drop' };
        return { ...e, sets: [...e.sets.slice(0, setIdx + 1), drop, ...e.sets.slice(setIdx + 1)] };
      },
      true,
    );
  };

  /** Enllaça (o desenllaça) un exercici amb el següent en superserie. */
  const toggleLink = (idx: number) =>
    updateActive((a) => {
      const ex = a.exercises;
      const linked = !!ex[idx].group && ex[idx].group === ex[idx + 1]?.group;
      const list = ex.map((e) => ({ ...e }));
      if (linked) {
        // Es trenca la cadena per ací
        const g = list[idx].group;
        const prevLinked = idx > 0 && list[idx - 1].group === g;
        const nextLinked = list[idx + 2]?.group === g;
        if (!prevLinked) list[idx].group = null;
        if (!nextLinked) list[idx + 1].group = null;
        else for (let k = idx + 1; k < list.length && list[k].group === g; k++) list[k].group = g + "'";
      } else {
        const g = list[idx].group ?? list[idx + 1].group ?? nextGroupLetter(list);
        list[idx].group = g;
        list[idx + 1].group = g;
      }
      return { ...a, exercises: list };
    }, true);

  /** Tria quin exercici fer ara (o torna a l'ordre del pla amb null). */
  const chooseExercise = (idx: number | null) =>
    updateActive(
      (a) => ({
        ...a,
        focus: idx,
        exercises: idx == null ? a.exercises : a.exercises.map((e, i) => (i === idx ? { ...e, skipped: false } : e)),
      }),
      true,
    );

  const answerRir = (rir: number) =>
    updateActive((a) => {
      if (!a.rirAsk) return a;
      const { ex, set } = a.rirAsk;
      // Descans intel·ligent: si ha costat molt, uns segons més; si ha sigut fàcil (accessoris), uns menys
      const exDef = getExercise(a.exercises[ex].exerciseId);
      const extra = state.settings.smartRest && exDef && a.rest ? restAdjustForRir(exDef, rir) : 0;
      const rest =
        a.rest && extra
          ? { ...a.rest, endsAt: Math.max(Date.now() + 5000, a.rest.endsAt + extra * 1000), total: Math.max(15, a.rest.total + extra) }
          : a.rest;
      return {
        ...a,
        rest,
        rirAsk: null,
        exercises: a.exercises.map((e, i) => (i === ex ? { ...e, sets: e.sets.map((s, j) => (j === set ? { ...s, rir } : s)) } : e)),
      };
    });

  const togglePause = () => {
    unlockAudio();
    updateActive((a) =>
      a.pausedAt
        ? { ...a, pausedAt: null, pausedMs: (a.pausedMs ?? 0) + (Date.now() - a.pausedAt) }
        : { ...a, pausedAt: Date.now(), rest: null },
    );
  };

  // Avís de canvi d'exercici: una sèrie més, pujar pes o passar al següent
  const exDone = active.exDone && active.exercises[active.exDone.ex] ? active.exDone.ex : null;
  const doneCard = (() => {
    if (exDone == null) return null;
    const d = active.exercises[exDone];
    const def = getExercise(d.exerciseId);
    if (!def) return null;
    const work = d.sets.filter((s) => s.done && s.kind !== 'warmup');
    const lastSet = work.at(-1);
    const w = parseNum(lastSet?.weight ?? '');
    const reps = Number(lastSet?.reps) || 0;
    const step = def.increment || weightStep(def);
    const cap = loadCap(def);
    const up = w != null && w > 0 && step > 0 && def.load !== 'corporal' && (cap == null || w + step <= cap) ? w + step : null;
    const nextName = current && current.ex !== exDone ? getExercise(active.exercises[current.ex].exerciseId)?.name : null;
    const unit = def.kind === 'time' ? 's' : 'reps';
    return (
      <View style={{ gap: 6, padding: Spacing.md, backgroundColor: c.card, borderTopWidth: 2, borderColor: c.success }}>
        <Txt style={{ fontWeight: '800', fontSize: 16 }}>{`✅ Acabat: ${def.name}`}</Txt>
        <Txt muted style={{ fontSize: 13 }}>
          {`${work.length} ${work.length === 1 ? 'sèrie' : 'sèries'}${lastSet ? ` · l’última: ${w != null && w > 0 ? `${fmtNum(w)} kg × ` : ''}${lastSet.reps} ${unit}` : ''}.`}
          {reps >= def.repMax && def.kind === 'reps' ? def.load === 'corporal' && !(w != null && w > 0) ? ` Has arribat al màxim de repeticions: la pròxima vegada, ${bodyweightTip(def)}.` : ' Has arribat al màxim de repeticions: si et veus fort, prova una sèrie amb més pes.' : ' Abans de canviar, vols fer-ne una més?'}
        </Txt>
        <Row style={{ flexWrap: 'wrap' }}>
          <Button small variant="secondary" title="＋ Una sèrie més" onPress={() => oneMore(exDone, lastSet?.weight ?? '')} />
          {up != null && <Button small variant="secondary" title={`＋ Una més amb ${fmtNum(up)} kg`} onPress={() => oneMore(exDone, fmtNum(up))} />}
        </Row>
        <Button
          title={nextName ? 'Passar al següent ›' : 'D’acord ›'}
          onPress={() => updateActive((a) => ({ ...a, exDone: null }))}
        />
        {nextName && <Txt muted style={{ fontSize: 13, textAlign: 'center' }}>{`Següent: ${nextName}`}</Txt>}
      </View>
    );
  })();

  const anyDone = active.exercises.some((e) => e.sets.some((x) => x.done));
  const warmCard = (
        <Card>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: showWarmup }} onPress={() => setShowWarmup((v) => !v)}>
            <Txt style={{ color: c.accent, fontWeight: '600' }}>{showWarmup ? '▾' : '▸'} {anyDone ? 'Escalfament general (5–6 min)' : 'Abans de començar: escalfament general (5–6 min)'}</Txt>
          </Pressable>
          {showWarmup && <GuidedRoutine title="Escalfament guiat" steps={WARMUP_STEPS} />}
          <Txt muted style={{ fontSize: 13 }}>
            {info.goal}. {info.weight}.
          </Txt>
          {(active.quick || active.deload || active.adapted || active.extra) && (
            <Txt muted style={{ fontSize: 13 }}>
              {[active.extra, active.adapted, active.minutes ? `Ajustat a ${active.minutes} min` : active.quick && 'Mode pressa', active.deload && 'Descàrrega'].filter(Boolean).join(' · ')}
            </Txt>
          )}
        </Card>
  );

  const finish = () => setAsk('choose');
  const save = () => {
    setAsk(null);
    const saved = finishWorkout();
    if (saved) router.replace({ pathname: '/historial/[id]', params: { id: saved.id, nou: '1' } });
    else router.replace('/');
  };
  const drop = () => {
    setAsk(null);
    discardActive();
    router.replace('/');
  };

  const discard = () =>
    confirm('Descartar entrenament', 'Es perdran totes les dades d’esta sessió.', 'Descartar', () => {
      discardActive();
      router.replace('/');
    });

  const header = (
    <View style={{ backgroundColor: c.card, borderBottomWidth: 1, borderColor: c.border, paddingHorizontal: Spacing.lg, paddingVertical: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View>
          <Txt muted style={{ fontSize: 12 }}>{paused ? 'En pausa' : 'Temps total'}</Txt>
          <Text
            accessibilityRole="timer"
            style={{ color: paused ? c.warning : c.text, fontSize: 26, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
            {fmtClock(elapsed)}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Txt muted style={{ fontSize: 12 }}>
            {doneSets}/{totalSets} sèries · RIR {rirNow}
          </Txt>

          <Row style={{ gap: 6 }}>
            <Button small variant="secondary" title="↶ Desfer" disabled={!canUndo} onPress={undoActive} />
            <Button small variant={paused ? 'primary' : 'secondary'} title={paused ? '▶ Reprendre' : '❚❚ Pausa'} onPress={togglePause} />
          </Row>
        </View>
      </Row>
      {left > 0 && (
        <Txt muted style={{ fontSize: 12, marginTop: 2 }} numberOfLines={1}>
          Queden ~{fmtMinutes(left)} · acabes {fmtHour(now + left * 1000)}
          {active.minutes ? ` · objectiu ${active.minutes} min` : ''}
        </Txt>
      )}
      <View style={{ height: 4, borderRadius: 2, backgroundColor: c.input, marginTop: 6, overflow: 'hidden' }}>
        <View style={{ width: `${totalSets ? (doneSets / totalSets) * 100 : 0}%`, height: '100%', backgroundColor: c.success }} />
      </View>
    </View>
  );

  const rirAsk = active.rirAsk;
  const rirEx = rirAsk ? getExercise(active.exercises[rirAsk.ex]?.exerciseId) : null;

  return (
    <>
      <Modal transparent visible={ask != null} animationType="fade" onRequestClose={() => setAsk(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: Spacing.lg }}>
          <Card style={{ gap: Spacing.sm }}>
            {ask === 'choose' && (
              <>
                <H2>Vols guardar este entrenament?</H2>
                <Txt muted>
                  {`Has fet ${doneSets} de ${totalSets} sèries${doneSets < totalSets ? ' (es guarden només les marcades)' : ''}.`}
                  {trial ? ' Estàs en mode prova: encara que el guardes, en eixir de la prova no quedarà.' : ''}
                </Txt>
                <Button title="💾 Sí, guardar-lo" onPress={() => setAsk('save')} />
                <Button variant="secondary" title="🧪 No, era una prova" onPress={() => setAsk('drop')} />
                <Button variant="ghost" title="Continuar entrenant" onPress={() => setAsk(null)} />
              </>
            )}
            {ask === 'save' && (
              <>
                <H2>Segur que el vols guardar?</H2>
                <Txt muted>Quedarà en l’historial i comptarà per al progrés, els rècords i la setmana.</Txt>
                <Button title="Sí, guardar" onPress={save} />
                <Button variant="ghost" title="No, tornar arrere" onPress={() => setAsk('choose')} />
              </>
            )}
            {ask === 'drop' && (
              <>
                <H2>Segur que no el vols guardar?</H2>
                <Txt muted>S’esborrarà tot el que has apuntat en esta sessió. No compta per a res i el pròxim entrenament serà el mateix que tocava.</Txt>
                <Button variant="danger" title="Sí, no guardar" onPress={drop} />
                <Button variant="ghost" title="No, tornar arrere" onPress={() => setAsk('choose')} />
              </>
            )}
          </Card>
        </View>
      </Modal>
      <Stack.Screen options={{ title: active.extra ? `Sessió extra · Setmana ${active.week}` : active.adapted ? `Sessió adaptada · Setmana ${active.week}` : `${dayName(day.key)} · Setmana ${active.week}` }} />
      <Screen
        scrollRef={scrollRef}
        header={header}
        footer={
          <RestTimer top={doneCard} rest={active.rest} alerts={alerts} onChange={(r) => updateActive((a) => ({ ...a, rest: r }))} />
        }>
        {notificationsSupported() && !alerts.notify && !state.settings.notifyAsked && notificationPermission() !== 'denied' && (
          <Card>
            <Txt style={{ fontWeight: '700' }}>🔔 Vols l’avís del descans amb el mòbil bloquejat?</Txt>
            <Txt muted style={{ fontSize: 13 }}>
              Si apagues la pantalla o mires una altra app, t’arribarà una notificació (amb vibració) quan acabe el descans.
            </Txt>
            <Row>
              <Button
                small
                title="Sí, activar-lo"
                onPress={async () => {
                  const ok = await requestNotifications();
                  updateSettings({ notifyAsked: true, alerts: { ...alerts, notify: ok } });
                }}
              />
              <Button small variant="ghost" title="Ara no" onPress={() => updateSettings({ notifyAsked: true })} />
            </Row>
          </Card>
        )}
        {!anyDone && warmCard}
        {active.pr && <PrBanner text={active.pr.text} onClose={() => updateActive((a) => ({ ...a, pr: null }))} />}
        {rirAsk && rirEx && (
          <RirPrompt
            title={`${rirEx.name} · sèrie ${workIndex(active.exercises[rirAsk.ex].sets, rirAsk.set) + 1}`}
            target={rirFor(rirEx, info)}
            accessory={!!rirEx.accessory}
            onAnswer={answerRir}
            onDismiss={() => updateActive((a) => ({ ...a, rirAsk: null }))}
          />
        )}
        {current ? (
          <NowCard
            key={`${current.ex}-${current.set}`}
            active={active}
            exIdx={current.ex}
            setIdx={current.set}
            now={now}
            paused={paused}
            onStart={() => startSet(current.ex, current.set)}
            onDone={() => completeSet(current.ex, current.set)}
            onRepeat={() => repeatSet(current.ex)}
            onDrop={() => addDrop(current.ex, current.set)}
            onSwap={(ex) => swapActiveExercise(current.ex, ex)}
            onChoose={chooseExercise}
            onSkip={() => updateExercise(current.ex, (e) => ({ ...e, skipped: true }), true)}
            onChange={(fn, undoable) => updateExercise(current.ex, fn, undoable)}
          />
        ) : (
          <Card style={{ borderColor: c.success, borderWidth: 1.5 }}>
            <H2>Tot fet! 🎉</H2>
            <Txt muted>Has acabat totes les sèries. Si tens 5 minuts, estira abans de guardar l’entrenament.</Txt>
            <GuidedRoutine title="Estiraments guiats" steps={COOLDOWN_STEPS} />
            <Button title="Acabar entrenament" onPress={finish} />
          </Card>
        )}

        {anyDone && warmCard}

        <Label>Tots els exercicis</Label>
        {active.exercises.map((draft, idx) => {
          const ex = getExercise(draft.exerciseId);
          if (!ex) return null;
          const nextDraft = active.exercises[idx + 1];
          return (
            <ExerciseCard
              key={draft.exerciseId}
              index={idx}
              ex={ex}
              draft={draft}
              isCurrent={current?.ex === idx}
              canLink={!!nextDraft}
              linkedNext={!!draft.group && draft.group === nextDraft?.group}
              onLink={() => toggleLink(idx)}
              onDoNow={() => chooseExercise(idx)}
              onChange={(fn, undoable) => updateExercise(idx, fn, undoable)}
              onComplete={(j) => completeSet(idx, j)}
              onUndo={(j) => undoSet(idx, j)}
              onRepeat={() => repeatSet(idx)}
            />
          );
        })}

        {adding ? (
          <ExercisePicker
            title="Afegir exercici a hui"
            exclude={active.exercises.map((e) => e.exerciseId)}
            onPick={(ex) => {
              addExerciseToActive(ex);
              setAdding(false);
            }}
            onCancel={() => setAdding(false)}
          />
        ) : (
          <Button variant="secondary" title="+ Afegir un exercici només per a hui" onPress={() => setAdding(true)} />
        )}

        <Card>
          <Label>Notes de la sessió</Label>
          <TextInput
            accessibilityLabel="Notes de la sessió"
            value={active.notes}
            onChangeText={(t) => updateActive((a) => ({ ...a, notes: t }))}
            placeholder="Com t’has trobat, energia, son…"
            placeholderTextColor={c.textSecondary}
            multiline
            style={{ color: c.text, backgroundColor: c.input, borderRadius: 10, padding: 10, minHeight: 70, fontSize: 15 }}
          />
        </Card>

        <Button title="Acabar entrenament" onPress={finish} />
        <Button title="Descartar" variant="ghost" onPress={discard} />
      </Screen>
    </>
  );
}

function nextGroupLetter(list: DraftExercise[]): string {
  const used = new Set(list.map((e) => e.group).filter(Boolean));
  for (let i = 0; i < 26; i++) {
    const g = String.fromCharCode(65 + i);
    if (!used.has(g)) return g;
  }
  return 'Z';
}

