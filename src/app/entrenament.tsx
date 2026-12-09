import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';

import { RestTimer, type RestState } from '@/components/rest-timer';
import { Button, Card, H2, Label, Notice, Row, Screen, Toggle, Txt } from '@/components/ui';
import { Spacing, useColors } from '@/constants/theme';
import { GENERAL_WARMUP, getDay, getExercise, LOAD_LABEL, weekInfo, type Exercise } from '@/data/plan';
import { useStore } from '@/data/store';
import type { DraftExercise, DraftSet } from '@/data/types';
import { confirm } from '@/logic/confirm';
import { fmtSeconds } from '@/logic/format';
import { formatSets, lastLogs, suggestFor } from '@/logic/progression';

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
  const { state, updateActive, finishWorkout, discardActive } = useStore();
  const active = state.active;
  const [rest, setRest] = useState<RestState>(null);
  const [showWarmup, setShowWarmup] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    // Pantalla sempre encesa durant l'entrenament (només en el mòbil)
    const native = Platform.OS !== 'web';
    const stopWeb = native ? null : keepScreenOnWeb();
    if (native) activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    const id = setInterval(() => setNow(Date.now()), 30_000);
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
  const totalSets = active.exercises.reduce((n, e) => n + e.sets.length, 0);
  const doneSets = active.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
  const minutes = Math.max(0, Math.floor((now - new Date(active.startedAt).getTime()) / 60_000));

  const updateExercise = (idx: number, fn: (e: DraftExercise) => DraftExercise) =>
    updateActive((a) => ({ ...a, exercises: a.exercises.map((e, i) => (i === idx ? fn(e) : e)) }));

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

  return (
    <>
      <Stack.Screen options={{ title: `${day.name} · Setmana ${active.week}` }} />
      <Screen footer={<RestTimer rest={rest} onChange={setRest} />}>
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Label>Objectiu: RIR {info.rir}</Label>
            <Txt muted style={{ fontSize: 13 }}>{minutes} min · {doneSets}/{totalSets} sèries</Txt>
          </Row>
          <Txt>{info.goal}. {info.weight}.</Txt>
          {(active.quick || active.deload) && (
            <Txt muted style={{ fontSize: 13 }}>
              {[active.quick && 'Mode pressa', active.deload && 'Descàrrega'].filter(Boolean).join(' · ')}
            </Txt>
          )}
          <Pressable onPress={() => setShowWarmup((v) => !v)}>
            <Txt style={{ color: c.accent, fontWeight: '600' }}>{showWarmup ? '▾' : '▸'} Escalfament general (5–6 min)</Txt>
          </Pressable>
          {showWarmup && GENERAL_WARMUP.map((w) => <Txt key={w} muted>• {w}</Txt>)}
        </Card>

        {active.exercises.map((draft, idx) => {
          const ex = getExercise(draft.exerciseId);
          if (!ex) return null;
          return (
            <ExerciseCard
              key={draft.exerciseId}
              index={idx}
              ex={ex}
              draft={draft}
              onChange={(fn) => updateExercise(idx, fn)}
              onSetDone={() => setRest({ endsAt: Date.now() + ex.restSec * 1000, total: ex.restSec, label: ex.name })}
            />
          );
        })}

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

type CardProps = {
  index: number;
  ex: Exercise;
  draft: DraftExercise;
  onChange: (fn: (e: DraftExercise) => DraftExercise) => void;
  onSetDone: () => void;
};

function ExerciseCard({ index, ex, draft, onChange, onSetDone }: CardProps) {
  const c = useColors();
  const { state } = useStore();
  const [open, setOpen] = useState(false);
  const history = lastLogs(state.workouts, ex.id);
  const suggestion = suggestFor(ex, history);
  const last = history[0];
  const unit = ex.kind === 'time' ? 's' : ex.perSide ? 'reps/cama' : 'reps';
  const allDone = draft.sets.length > 0 && draft.sets.every((s) => s.done);

  const setField = (i: number, patch: Partial<DraftSet>) =>
    onChange((e) => ({ ...e, sets: e.sets.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));

  const placeholderReps = (i: number) => {
    // Si toca pujar pes, es torna al mínim del rang
    if (suggestion.tone === 'up' && suggestion.weight != null) return String(ex.repMin);
    const prev = last?.log.sets[i]?.reps ?? last?.log.sets.at(-1)?.reps;
    return String(prev ?? ex.repMin);
  };

  const toggleDone = (i: number) => {
    const s = draft.sets[i];
    if (s.done) {
      setField(i, { done: false });
      return;
    }
    onChange((e) => {
      const sets = e.sets.map((st, j) => {
        if (j === i) return { ...st, reps: st.reps.trim() || placeholderReps(i), done: true };
        // Copia el pes a les sèries següents que encara estan buides
        if (j > i && !st.done && st.weight.trim() === '') return { ...st, weight: e.sets[i].weight };
        return st;
      });
      return { ...e, sets };
    });
    onSetDone();
  };

  return (
    <Card style={allDone ? { borderColor: c.success, borderWidth: 1.5 } : undefined}>
      <Row style={{ alignItems: 'flex-start' }}>
        <Text style={{ color: c.accent, fontWeight: '800', fontSize: 18, width: 24 }}>{index + 1}</Text>
        <View style={{ flex: 1, gap: 2 }}>
          <H2>{ex.name}</H2>
          <Txt muted style={{ fontSize: 13 }}>
            {ex.sets} × {ex.repMin}–{ex.repMax} {unit} · descans {fmtSeconds(ex.restSec)} · {LOAD_LABEL[ex.load]}
          </Txt>
        </View>
      </Row>

      {suggestion.pain && <Notice tone="warn">⚠︎ L’últim dia vas marcar molèstia en este exercici. Comença suau i, si torna, canvia’l o revisa la tècnica.</Notice>}
      <Notice tone={suggestion.tone}>{suggestion.text}</Notice>
      {last && (
        <Txt muted style={{ fontSize: 13 }}>
          Últim dia: {formatSets(ex, last.log.sets)}
        </Txt>
      )}

      {(ex.warmup.length > 0 || ex.cue || ex.alternative) && (
        <Pressable onPress={() => setOpen((v) => !v)}>
          <Txt style={{ color: c.accent, fontWeight: '600', fontSize: 14 }}>
            {open ? '▾' : '▸'} {ex.warmup.length > 0 ? 'Escalfament i tècnica' : 'Tècnica'}
          </Txt>
        </Pressable>
      )}
      {open && (
        <View style={{ gap: 4 }}>
          {ex.warmup.map((w, i) => (
            <Txt key={i} muted style={{ fontSize: 14 }}>Escalfament {i + 1}: {w}</Txt>
          ))}
          {ex.cue && <Txt style={{ fontSize: 14 }}>💡 {ex.cue}</Txt>}
          {ex.alternative && <Txt muted style={{ fontSize: 14 }}>↔︎ {ex.alternative}</Txt>}
        </View>
      )}

      <View style={{ gap: 6, marginTop: Spacing.xs }}>
        <Row>
          <Txt muted style={{ width: 28, fontSize: 12 }}>#</Txt>
          <Txt muted style={{ flex: 1, fontSize: 12, textAlign: 'center' }}>Pes (kg)</Txt>
          <Txt muted style={{ flex: 1, fontSize: 12, textAlign: 'center' }}>{ex.kind === 'time' ? 'Segons' : 'Reps'}</Txt>
          <View style={{ width: 48 }} />
        </Row>
        {draft.sets.map((s, i) => (
          <Row key={i}>
            <Txt style={{ width: 28, fontWeight: '700' }}>{i + 1}</Txt>
            <NumInput
              value={s.weight}
              placeholder={ex.load === 'corporal' ? '0' : '—'}
              done={s.done}
              onChange={(t) => setField(i, { weight: t })}
            />
            <NumInput value={s.reps} placeholder={placeholderReps(i)} done={s.done} onChange={(t) => setField(i, { reps: t })} />
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: s.done }}
              accessibilityLabel={`Sèrie ${i + 1} feta`}
              onPress={() => toggleDone(i)}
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

      <Row style={{ flexWrap: 'wrap', marginTop: Spacing.xs }}>
        <Button
          small
          variant="secondary"
          title="+ Sèrie"
          onPress={() =>
            onChange((e) => ({
              ...e,
              sets: [...e.sets, { weight: e.sets.at(-1)?.weight ?? '', reps: '', done: false }],
            }))
          }
        />
        {draft.sets.length > 1 && !draft.sets.at(-1)?.done && (
          <Button small variant="secondary" title="− Sèrie" onPress={() => onChange((e) => ({ ...e, sets: e.sets.slice(0, -1) }))} />
        )}
        <Toggle label="Molèstia" value={draft.pain} onChange={(v) => onChange((e) => ({ ...e, pain: v }))} />
      </Row>
    </Card>
  );
}

function NumInput({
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
        paddingHorizontal: 12,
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
