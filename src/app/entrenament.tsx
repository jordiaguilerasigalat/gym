import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';

import { ExerciseImage } from '@/components/exercise-image';
import { ExercisePicker } from '@/components/exercise-picker';
import { RestTimer } from '@/components/rest-timer';
import { Button, Card, H2, Label, Notice, Row, Screen, Toggle, Txt } from '@/components/ui';
import { Spacing, useColors } from '@/constants/theme';
import { GENERAL_WARMUP, getDay, getExercise, LOAD_LABEL, weekInfo, type Exercise } from '@/data/plan';
import { activeSeconds, useDayName, useStore } from '@/data/store';
import type { ActiveWorkout, DraftExercise, DraftSet } from '@/data/types';
import { unlockAudio } from '@/logic/alerts';
import { confirm } from '@/logic/confirm';
import { fmtSeconds, parseNum } from '@/logic/format';
import { formatSets, lastLogs, suggestFor, type LastEntry } from '@/logic/progression';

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

/** Primera sèrie pendent (saltant exercicis saltats). */
function findCurrent(a: ActiveWorkout): { ex: number; set: number } | null {
  for (let i = 0; i < a.exercises.length; i++) {
    const e = a.exercises[i];
    if (e.skipped) continue;
    const j = e.sets.findIndex((s) => !s.done);
    if (j >= 0) return { ex: i, set: j };
  }
  return null;
}

/** Repeticions proposades per a una sèrie (les de l'últim dia, o el mínim si toca pujar pes). */
function targetReps(ex: Exercise, history: LastEntry[], setIdx: number): string {
  const s = suggestFor(ex, history);
  if (s.tone === 'up' && s.weight != null) return String(ex.repMin);
  const last = history[0];
  const prev = last?.log.sets[setIdx]?.reps ?? last?.log.sets.at(-1)?.reps;
  return String(prev ?? ex.repMin);
}

export default function Entrenament() {
  const c = useColors();
  const { state, updateActive, finishWorkout, discardActive, addExerciseToActive } = useStore();
  const [adding, setAdding] = useState(false);
  const dayName = useDayName();
  const active = state.active;
  const alerts = state.settings.alerts;
  const [showWarmup, setShowWarmup] = useState(false);
  const [now, setNow] = useState(Date.now());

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

  if (!active) {
    return (
      <Screen>
        <Txt>No hi ha cap entrenament en marxa.</Txt>
        <Button title="Tornar a l’inici" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const day = getDay(active.dayKey)!;
  const info = weekInfo(active.week);
  const live = active.exercises.filter((e) => !e.skipped);
  const totalSets = live.reduce((n, e) => n + e.sets.length, 0);
  const doneSets = live.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
  const current = findCurrent(active);
  const paused = !!active.pausedAt;
  const elapsed = activeSeconds(active, now);

  const updateExercise = (idx: number, fn: (e: DraftExercise) => DraftExercise) =>
    updateActive((a) => ({ ...a, exercises: a.exercises.map((e, i) => (i === idx ? fn(e) : e)) }));

  const label = (a: ActiveWorkout, pos: { ex: number; set: number } | null) => {
    if (!pos) return undefined;
    const ex = getExercise(a.exercises[pos.ex].exerciseId);
    return ex ? `${ex.name} · sèrie ${pos.set + 1}` : undefined;
  };

  const startSet = (exIdx: number, setIdx: number) => {
    unlockAudio();
    updateActive((a) => ({
      ...a,
      rest: null,
      pausedAt: null,
      pausedMs: (a.pausedMs ?? 0) + (a.pausedAt ? Date.now() - a.pausedAt : 0),
      exercises: a.exercises.map((e, i) =>
        i === exIdx ? { ...e, sets: e.sets.map((s, j) => (j === setIdx ? { ...s, startedAt: Date.now() } : s)) } : e,
      ),
    }));
  };

  /** Marca una sèrie com a feta i arranca el descans. */
  const completeSet = (exIdx: number, setIdx: number) => {
    unlockAudio();
    const ex = getExercise(active.exercises[exIdx].exerciseId)!;
    const history = lastLogs(state.workouts, ex.id);
    updateActive((a) => {
      const t = Date.now();
      const exercises = a.exercises.map((e, i) => {
        if (i !== exIdx) return e;
        const sets = e.sets.map((s, j): DraftSet => {
          if (j === setIdx) {
            let reps = s.reps.trim();
            // En exercicis per temps, el cronòmetre de la sèrie apunta els segons
            if (!reps && ex.kind === 'time' && s.startedAt) reps = String(Math.round((t - s.startedAt) / 1000));
            if (!reps) reps = targetReps(ex, history, j);
            return { ...s, reps, done: true, doneAt: t };
          }
          // Copia el pes a les sèries següents que encara estan buides
          if (j > setIdx && !s.done && s.weight.trim() === '') return { ...s, weight: e.sets[setIdx].weight };
          return s;
        });
        return { ...e, sets, skipped: false };
      });
      const next = findCurrent({ ...a, exercises });
      const rest = next
        ? { endsAt: t + ex.restSec * 1000, total: ex.restSec, label: ex.name, next: label({ ...a, exercises }, next) }
        : null;
      return { ...a, exercises, rest };
    });
  };

  const undoSet = (exIdx: number, setIdx: number) =>
    updateExercise(exIdx, (e) => ({
      ...e,
      sets: e.sets.map((s, j) => (j === setIdx ? { ...s, done: false, doneAt: undefined, startedAt: undefined } : s)),
    }));

  const repeatSet = (exIdx: number) =>
    updateExercise(exIdx, (e) => {
      const lastDone = [...e.sets].reverse().find((s) => s.done) ?? e.sets.at(-1);
      return { ...e, skipped: false, sets: [...e.sets, { weight: lastDone?.weight ?? '', reps: '', done: false }] };
    });

  const togglePause = () => {
    unlockAudio();
    updateActive((a) =>
      a.pausedAt
        ? { ...a, pausedAt: null, pausedMs: (a.pausedMs ?? 0) + (Date.now() - a.pausedAt) }
        : { ...a, pausedAt: Date.now(), rest: null },
    );
  };

  const finish = () => {
    const doIt = () => {
      const saved = finishWorkout();
      if (saved) router.replace({ pathname: '/historial/[id]', params: { id: saved.id, nou: '1' } });
      else router.replace('/');
    };
    if (doneSets < totalSets) {
      confirm('Acabar entrenament', `Has fet ${doneSets} de ${totalSets} sèries. Es guardaran només les marcades.`, 'Acabar', doIt);
    } else doIt();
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
          <Text style={{ color: paused ? c.warning : c.text, fontSize: 26, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
            {fmtClock(elapsed)}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Txt muted style={{ fontSize: 12 }}>
            {doneSets}/{totalSets} sèries · RIR {info.rir}
          </Txt>
          <Button small variant={paused ? 'primary' : 'secondary'} title={paused ? '▶ Reprendre' : '❚❚ Pausa'} onPress={togglePause} />
        </View>
      </Row>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: c.input, marginTop: 6, overflow: 'hidden' }}>
        <View style={{ width: `${totalSets ? (doneSets / totalSets) * 100 : 0}%`, height: '100%', backgroundColor: c.success }} />
      </View>
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ title: `${dayName(day.key)} · Setmana ${active.week}` }} />
      <Screen
        header={header}
        footer={<RestTimer rest={active.rest} alerts={alerts} onChange={(r) => updateActive((a) => ({ ...a, rest: r }))} />}>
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
            onSkip={() => updateExercise(current.ex, (e) => ({ ...e, skipped: true }))}
            onChange={(fn) => updateExercise(current.ex, fn)}
          />
        ) : (
          <Card style={{ borderColor: c.success, borderWidth: 1.5 }}>
            <H2>Tot fet! 🎉</H2>
            <Txt muted>Has acabat totes les sèries. Guarda l’entrenament quan vulgues.</Txt>
            <Button title="Acabar entrenament" onPress={finish} />
          </Card>
        )}

        <Card>
          <Pressable onPress={() => setShowWarmup((v) => !v)}>
            <Txt style={{ color: c.accent, fontWeight: '600' }}>{showWarmup ? '▾' : '▸'} Escalfament general (5–6 min)</Txt>
          </Pressable>
          {showWarmup && GENERAL_WARMUP.map((w) => <Txt key={w} muted>• {w}</Txt>)}
          <Txt muted style={{ fontSize: 13 }}>
            {info.goal}. {info.weight}.
          </Txt>
          {(active.quick || active.deload) && (
            <Txt muted style={{ fontSize: 13 }}>
              {[active.quick && 'Mode pressa', active.deload && 'Descàrrega'].filter(Boolean).join(' · ')}
            </Txt>
          )}
        </Card>

        <Label>Tots els exercicis</Label>
        {active.exercises.map((draft, idx) => {
          const ex = getExercise(draft.exerciseId);
          if (!ex) return null;
          return (
            <ExerciseCard
              key={draft.exerciseId}
              index={idx}
              ex={ex}
              draft={draft}
              isCurrent={current?.ex === idx}
              onChange={(fn) => updateExercise(idx, fn)}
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

function fmtClock(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ---------- Targeta «Ara» ----------

type NowProps = {
  active: ActiveWorkout;
  exIdx: number;
  setIdx: number;
  now: number;
  paused: boolean;
  onStart: () => void;
  onDone: () => void;
  onRepeat: () => void;
  onSkip: () => void;
  onChange: (fn: (e: DraftExercise) => DraftExercise) => void;
};

function NowCard({ active, exIdx, setIdx, now, paused, onStart, onDone, onRepeat, onSkip, onChange }: NowProps) {
  const c = useColors();
  const { state } = useStore();
  const draft = active.exercises[exIdx];
  const ex = getExercise(draft.exerciseId)!;
  const set = draft.sets[setIdx];
  const history = lastLogs(state.workouts, ex.id);
  const suggestion = suggestFor(ex, history);
  const running = !!set.startedAt && !paused;
  const setElapsed = set.startedAt ? Math.max(0, Math.floor((now - set.startedAt) / 1000)) : 0;
  const unit = ex.kind === 'time' ? 's' : ex.perSide ? 'reps/cama' : 'reps';

  const setField = (patch: Partial<DraftSet>) =>
    onChange((e) => ({ ...e, sets: e.sets.map((s, j) => (j === setIdx ? { ...s, ...patch } : s)) }));

  return (
    <Card style={{ borderColor: c.accent, borderWidth: 2 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Label>
          Ara · exercici {exIdx + 1} de {active.exercises.length}
        </Label>
        <Txt muted style={{ fontSize: 13 }}>descans {fmtSeconds(ex.restSec)}</Txt>
      </Row>
      <H2 style={{ fontSize: 21, lineHeight: 27 }}>{ex.name}</H2>
      <ExerciseImage id={ex.id} height={190} />
      <Txt>
        <Txt style={{ fontWeight: '800', color: c.accent }}>
          Sèrie {setIdx + 1} de {draft.sets.length}
        </Txt>{' '}
        · objectiu {ex.repMin}–{ex.repMax} {unit}
      </Txt>
      {suggestion.pain && <Notice tone="warn">⚠︎ L’últim dia vas marcar molèstia. Comença suau.</Notice>}
      {setIdx === 0 && <Notice tone={suggestion.tone}>{suggestion.text}</Notice>}

      <Row>
        <BigInput
          label="Pes (kg)"
          value={set.weight}
          placeholder={ex.load === 'corporal' ? '0' : '—'}
          step={weightStep(ex)}
          onChange={(t) => setField({ weight: t })}
        />
        <BigInput
          label={ex.kind === 'time' ? 'Segons' : 'Reps'}
          value={set.reps}
          placeholder={ex.kind === 'time' && set.startedAt ? String(setElapsed) : targetReps(ex, history, setIdx)}
          step={ex.kind === 'time' ? 5 : 1}
          onChange={(t) => setField({ reps: t })}
        />
      </Row>

      {set.startedAt ? (
        <View style={{ alignItems: 'center', paddingVertical: 4 }}>
          <Txt muted style={{ fontSize: 12 }}>{ex.kind === 'time' ? 'Aguantant…' : 'Sèrie en marxa'}</Txt>
          <Text
            style={{ color: running ? c.accent : c.textSecondary, fontSize: 44, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
            {fmtSeconds(setElapsed)}
          </Text>
          {ex.kind === 'time' && setElapsed >= ex.repMax && (
            <Txt style={{ color: c.success, fontWeight: '700' }}>Objectiu de {ex.repMax} s complit!</Txt>
          )}
        </View>
      ) : null}

      {set.startedAt ? (
        <Button title="✓ Sèrie feta" onPress={onDone} style={{ minHeight: 60 }} />
      ) : (
        <Row>
          <Button style={{ flex: 1, minHeight: 60 }} title="▶ Començar sèrie" onPress={onStart} />
          <Button style={{ flex: 1, minHeight: 60 }} variant="secondary" title="✓ Ja feta" onPress={onDone} />
        </Row>
      )}
      <Row style={{ flexWrap: 'wrap' }}>
        <Button small variant="secondary" title="↻ Repetir sèrie" onPress={onRepeat} />
        <Button small variant="secondary" title="⏭ Saltar exercici" onPress={onSkip} />
        <Toggle label="Molèstia" value={draft.pain} onChange={(v) => onChange((e) => ({ ...e, pain: v }))} />
      </Row>
    </Card>
  );
}

/** Quant puja o baixa el pes amb els botons −/+ */
function weightStep(ex: Exercise): number {
  if (ex.load === 'manuelles') return 1;
  if (ex.increment > 0) return ex.increment;
  return 2.5;
}

function BigInput({
  label,
  value,
  placeholder,
  step,
  onChange,
}: {
  label: string;
  value: string;
  placeholder: string;
  step: number;
  onChange: (t: string) => void;
}) {
  const c = useColors();
  const bump = (dir: 1 | -1) => {
    const base = parseNum(value) ?? parseNum(placeholder) ?? 0;
    const next = Math.max(0, Math.round((base + dir * step) * 100) / 100);
    onChange(String(next).replace('.', ','));
  };
  const btn = (dir: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${dir > 0 ? 'Pujar' : 'Baixar'} ${label}`}
      onPress={() => bump(dir)}
      style={({ pressed }) => ({
        width: 40,
        height: 56,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: c.input,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Text style={{ color: c.accent, fontSize: 24, fontWeight: '800' }}>{dir > 0 ? '+' : '−'}</Text>
    </Pressable>
  );
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
      <Txt muted style={{ fontSize: 12, textAlign: 'center' }}>{label}</Txt>
      <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
      {btn(-1)}
      <View style={{ flex: 1, minWidth: 0 }}>
      <TextInput
        value={value}
        onChangeText={(t) => onChange(t.replace(/[^0-9.,]/g, ''))}
        placeholder={placeholder}
        placeholderTextColor={c.textSecondary}
        keyboardType="decimal-pad"
        inputMode="decimal"
        selectTextOnFocus
        style={{
          width: '100%',
          height: 56,
          borderRadius: 12,
          fontSize: 24,
          fontWeight: '700',
          color: c.text,
          backgroundColor: c.input,
          textAlign: 'center',
        }}
      />
      </View>
      {btn(1)}
      </View>
    </View>
  );
}

// ---------- Llista d'exercicis ----------

type CardProps = {
  index: number;
  ex: Exercise;
  draft: DraftExercise;
  isCurrent: boolean;
  onChange: (fn: (e: DraftExercise) => DraftExercise) => void;
  onComplete: (setIdx: number) => void;
  onUndo: (setIdx: number) => void;
  onRepeat: () => void;
};

function ExerciseCard({ index, ex, draft, isCurrent, onChange, onComplete, onUndo, onRepeat }: CardProps) {
  const c = useColors();
  const { state } = useStore();
  const history = lastLogs(state.workouts, ex.id);
  const last = history[0];
  const allDone = draft.sets.length > 0 && draft.sets.every((s) => s.done);
  const [open, setOpen] = useState(false);
  const status = draft.skipped
    ? 'Saltat'
    : allDone
      ? 'Fet ✓'
      : isCurrent
        ? 'Ara'
        : draft.sets.some((s) => s.done)
          ? 'A mitges'
          : 'Pendent';
  const statusColor = draft.skipped ? c.textSecondary : allDone ? c.success : isCurrent ? c.accent : c.textSecondary;
  const unit = ex.kind === 'time' ? 's' : ex.perSide ? 'reps/cama' : 'reps';

  const setField = (i: number, patch: Partial<DraftSet>) =>
    onChange((e) => ({ ...e, sets: e.sets.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));

  const done = draft.sets.filter((s) => s.done && s.doneAt);
  const starts = done.map((s) => s.startedAt ?? s.doneAt!);
  const exSec = allDone && done.length > 0 ? Math.round((Math.max(...done.map((s) => s.doneAt!)) - Math.min(...starts)) / 1000) : null;

  return (
    <Card style={[allDone && { borderColor: c.success, borderWidth: 1.5 }, draft.skipped && { opacity: 0.6 }]}>
      <Pressable accessibilityRole="button" onPress={() => setOpen((v) => !v)}>
        <Row style={{ alignItems: 'flex-start' }}>
          <Text style={{ color: c.accent, fontWeight: '800', fontSize: 18, width: 24 }}>{index + 1}</Text>
          <View style={{ flex: 1, gap: 2 }}>
            <H2 style={{ fontSize: 16, lineHeight: 22 }}>{ex.name}</H2>
            <Txt muted style={{ fontSize: 13 }}>
              {draft.sets.filter((s) => s.done).length}/{draft.sets.length} sèries · {ex.repMin}–{ex.repMax} {unit}
              {exSec ? ` · ${fmtSeconds(exSec)} min` : ''}
            </Txt>
          </View>
          <Text style={{ color: statusColor, fontWeight: '700', fontSize: 13 }}>
            {status} {open ? '▾' : '▸'}
          </Text>
        </Row>
      </Pressable>

      {draft.skipped && (
        <Button small variant="secondary" title="Desfer: vull fer-lo" onPress={() => onChange((e) => ({ ...e, skipped: false }))} />
      )}

      {open && !draft.skipped && (
        <>
          <ExerciseImage id={ex.id} height={170} />
          <Txt muted style={{ fontSize: 13 }}>{LOAD_LABEL[ex.load]}</Txt>
          {last && <Txt muted style={{ fontSize: 13 }}>Últim dia: {formatSets(ex, last.log.sets)}</Txt>}
          {ex.warmup.map((w, i) => (
            <Txt key={i} muted style={{ fontSize: 13 }}>
              Escalfament {i + 1}: {w}
            </Txt>
          ))}
          {ex.cue && <Txt style={{ fontSize: 13 }}>💡 {ex.cue}</Txt>}
          {ex.alternative && <Txt muted style={{ fontSize: 13 }}>↔︎ {ex.alternative}</Txt>}

          <View style={{ gap: 6, marginTop: Spacing.xs }}>
            {draft.sets.map((s, i) => (
              <Row key={i}>
                <Txt style={{ width: 22, fontWeight: '700' }}>{i + 1}</Txt>
                <SmallInput value={s.weight} placeholder="kg" done={s.done} onChange={(t) => setField(i, { weight: t })} />
                <SmallInput
                  value={s.reps}
                  placeholder={targetReps(ex, history, i)}
                  done={s.done}
                  onChange={(t) => setField(i, { reps: t })}
                />
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: s.done }}
                  accessibilityLabel={`${ex.name}: sèrie ${i + 1} feta`}
                  onPress={() => (s.done ? onUndo(i) : onComplete(i))}
                  style={({ pressed }) => ({
                    width: 48,
                    height: 44,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: s.done ? c.success : c.input,
                    opacity: pressed ? 0.7 : 1,
                  })}>
                  <Text style={{ color: s.done ? '#fff' : c.textSecondary, fontSize: 20, fontWeight: '800' }}>✓</Text>
                </Pressable>
              </Row>
            ))}
          </View>
          <Row style={{ flexWrap: 'wrap' }}>
            <Button small variant="secondary" title="↻ Repetir sèrie" onPress={onRepeat} />
            {draft.sets.length > 1 && !draft.sets.at(-1)?.done && (
              <Button small variant="secondary" title="− Sèrie" onPress={() => onChange((e) => ({ ...e, sets: e.sets.slice(0, -1) }))} />
            )}
            {!allDone && <Button small variant="secondary" title="⏭ Saltar" onPress={() => onChange((e) => ({ ...e, skipped: true }))} />}
            <Toggle label="Molèstia" value={draft.pain} onChange={(v) => onChange((e) => ({ ...e, pain: v }))} />
          </Row>
        </>
      )}
    </Card>
  );
}

function SmallInput({
  value,
  placeholder,
  done,
  onChange,
}: {
  value: string;
  placeholder: string;
  done: boolean;
  onChange: (t: string) => void;
}) {
  const c = useColors();
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <TextInput
        value={value}
        onChangeText={(t) => onChange(t.replace(/[^0-9.,]/g, ''))}
        placeholder={placeholder}
        placeholderTextColor={c.textSecondary}
        keyboardType="decimal-pad"
        inputMode="decimal"
        selectTextOnFocus
        style={{
          width: '100%',
          height: 44,
          borderRadius: 10,
          fontSize: 18,
          fontWeight: '600',
          color: c.text,
          backgroundColor: done ? c.successBg : c.input,
          textAlign: 'center',
        }}
      />
    </View>
  );
}
