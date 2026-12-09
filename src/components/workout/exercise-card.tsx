// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { ExerciseImage } from '@/components/exercise-image';
import { TechniqueBox } from '@/components/technique';
import { Button, Card, H2, Row, Toggle, Txt } from '@/components/ui';
import { Spacing, useColors } from '@/constants/theme';
import { LOAD_LABEL, type Exercise } from '@/data/plan';
import { useStore } from '@/data/store';
import type { DraftExercise, DraftSet, SetKind } from '@/data/types';
import { fmtSeconds } from '@/logic/format';
import { formatSets, lastLogs } from '@/logic/progression';
import { SmallInput } from './inputs';
import { setTag, targetReps } from './session';

type CardProps = {
  index: number;
  ex: Exercise;
  draft: DraftExercise;
  isCurrent: boolean;
  /** Es pot enllaçar en superserie amb el següent */
  canLink: boolean;
  linkedNext: boolean;
  onLink: () => void;
  onDoNow: () => void;
  onChange: (fn: (e: DraftExercise) => DraftExercise, undoable?: boolean) => void;
  onComplete: (setIdx: number) => void;
  onUndo: (setIdx: number) => void;
  onRepeat: () => void;
};

const NEXT_KIND: Record<string, SetKind | undefined> = { normal: 'warmup', warmup: 'drop', drop: 'failure', failure: undefined };
const KIND_NAME: Record<string, string> = { normal: 'normal', warmup: 'escalfament', drop: 'descendent', failure: 'al fallo' };

export function ExerciseCard({ index, ex, draft, isCurrent, canLink, linkedNext, onLink, onDoNow, onChange, onComplete, onUndo, onRepeat }: CardProps) {
  const c = useColors();
  const { state, setExerciseNote } = useStore();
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
  const split = !!draft.splitSides;
  const unit = ex.kind === 'time' ? 's' : ex.perSide && !split ? 'reps/cama' : 'reps';
  const work = draft.sets.filter((s) => s.kind !== 'warmup');
  const hasWarmSets = draft.sets.some((s) => s.kind === 'warmup');

  const setField = (i: number, patch: Partial<DraftSet>, undoable?: boolean) =>
    onChange((e) => ({ ...e, sets: e.sets.map((s, j) => (j === i ? { ...s, ...patch } : s)) }), undoable);

  const done = draft.sets.filter((s) => s.done && s.doneAt);
  const starts = done.map((s) => s.startedAt ?? s.doneAt!);
  const exSec = allDone && done.length > 0 ? Math.round((Math.max(...done.map((s) => s.doneAt!)) - Math.min(...starts)) / 1000) : null;

  return (
    <Card style={[allDone && { borderColor: c.success, borderWidth: 1.5 }, draft.skipped && { opacity: 0.6 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${ex.name}, ${status}`}
        onPress={() => setOpen((v) => !v)}>
        <Row style={{ alignItems: 'flex-start' }}>
          <Text style={{ color: c.accent, fontWeight: '800', fontSize: 18, width: 24 }}>{index + 1}</Text>
          <View style={{ flex: 1, gap: 2 }}>
            <H2 style={{ fontSize: 16, lineHeight: 22 }}>
              {draft.group ? `🔗${draft.group} ` : ''}
              {ex.name}
            </H2>
            <Txt muted style={{ fontSize: 13 }}>
              {work.filter((s) => s.done).length}/{work.length} sèries · {ex.repMin}–{ex.repMax} {unit}
              {exSec ? ` · ${fmtSeconds(exSec)} min` : ''}
            </Txt>
          </View>
          <Text style={{ color: statusColor, fontWeight: '700', fontSize: 13 }}>
            {status} {open ? '▾' : '▸'}
          </Text>
        </Row>
      </Pressable>

      {draft.skipped && <Button small variant="secondary" title="Desfer: vull fer-lo ara" onPress={onDoNow} />}
      {!draft.skipped && !isCurrent && !allDone && <Button small variant="secondary" title="▶ Fer-lo ara" onPress={onDoNow} />}

      {open && !draft.skipped && (
        <>
          <ExerciseImage id={ex.id} height={170} />
          <TechniqueBox id={ex.id} />
          <Txt muted style={{ fontSize: 13 }}>{LOAD_LABEL[ex.load]}</Txt>
          {last && <Txt muted style={{ fontSize: 13 }}>Últim dia: {formatSets(ex, last.log.sets)}</Txt>}
          {!hasWarmSets &&
            ex.warmup.map((w, i) => (
              <Txt key={i} muted style={{ fontSize: 13 }}>
                Escalfament {i + 1}: {w}
              </Txt>
            ))}
          {ex.cue && <Txt style={{ fontSize: 13 }}>💡 {ex.cue}</Txt>}
          {ex.alternative && <Txt muted style={{ fontSize: 13 }}>↔︎ {ex.alternative}</Txt>}
          <TextInput
            accessibilityLabel={`Nota per a ${ex.name}`}
            value={state.exerciseNotes[ex.id] ?? ''}
            onChangeText={(t) => setExerciseNote(ex.id, t)}
            placeholder="📝 Nota que es recordarà (seient, agarre…)"
            placeholderTextColor={c.textSecondary}
            style={{ color: c.text, backgroundColor: c.input, borderRadius: 10, padding: 10, fontSize: 14 }}
          />

          <Txt muted style={{ fontSize: 12 }}>Toca el número per a canviar el tipus: E escalfament · D descendent · F al fallo</Txt>
          <View style={{ gap: 6 }}>
            {draft.sets.map((s, i) => {
              const tag = setTag(draft.sets, i);
              const kindKey = s.kind ?? 'normal';
              return (
                <Row key={i}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Sèrie ${i + 1}: ${KIND_NAME[kindKey]}. Toca per a canviar el tipus`}
                    onPress={() => setField(i, { kind: NEXT_KIND[kindKey], rir: NEXT_KIND[kindKey] === 'failure' ? 0 : s.rir }, true)}
                    style={{
                      width: 30,
                      height: 44,
                      borderRadius: 8,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: s.kind ? c.warningBg : 'transparent',
                    }}>
                    <Text style={{ color: s.kind ? c.warning : c.text, fontWeight: '800', fontSize: 15 }}>{tag}</Text>
                  </Pressable>
                  <SmallInput label={`Pes sèrie ${i + 1}`} value={s.weight} placeholder="kg" done={s.done} onChange={(t) => setField(i, { weight: t })} />
                  <SmallInput
                    label={split ? `Reps esquerra sèrie ${i + 1}` : `Reps sèrie ${i + 1}`}
                    value={s.reps}
                    placeholder={targetReps(ex, history, draft.sets, i)}
                    done={s.done}
                    onChange={(t) => setField(i, { reps: t })}
                  />
                  {split && (
                    <SmallInput
                      label={`Reps dreta sèrie ${i + 1}`}
                      value={s.right ?? ''}
                      placeholder="dta"
                      done={s.done}
                      onChange={(t) => setField(i, { right: t })}
                    />
                  )}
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
                    <Text style={{ color: s.done ? '#fff' : c.textSecondary, fontSize: s.done && s.rir != null ? 13 : 20, fontWeight: '800' }}>
                      {s.done && s.rir != null ? `✓ R${s.rir}` : '✓'}
                    </Text>
                  </Pressable>
                </Row>
              );
            })}
          </View>
          <Row style={{ flexWrap: 'wrap' }}>
            <Button small variant="secondary" title="↻ Repetir sèrie" onPress={onRepeat} />
            {draft.sets.length > 1 && !draft.sets.at(-1)?.done && (
              <Button small variant="secondary" title="− Sèrie" onPress={() => onChange((e) => ({ ...e, sets: e.sets.slice(0, -1) }), true)} />
            )}
            {!allDone && <Button small variant="secondary" title="⏭ Saltar" onPress={() => onChange((e) => ({ ...e, skipped: true }), true)} />}
          </Row>
          <Row style={{ flexWrap: 'wrap', gap: Spacing.xs }}>
            <Toggle label="Molèstia" value={draft.pain} onChange={(v) => onChange((e) => ({ ...e, pain: v }))} />
            {ex.perSide && <Toggle label="Cada costat a part" value={split} onChange={(v) => onChange((e) => ({ ...e, splitSides: v }))} />}
            {canLink && <Toggle label="🔗 Superserie amb el següent" value={linkedNext} onChange={onLink} />}
          </Row>
        </>
      )}
    </Card>
  );
}
