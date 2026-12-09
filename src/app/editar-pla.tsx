// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { ExerciseThumb } from '@/components/exercise-image';
import { ExercisePicker } from '@/components/exercise-picker';
import { Button, Card, H2, Label, Notice, Row, Screen, Toggle, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { getBaseDays, getDays, getExercise, getPlace, LOAD_LABEL, replaceKeeping, type DayKey, type Exercise, type LoadType } from '@/data/plan';
import { useDayName, useStore } from '@/data/store';
import { confirm } from '@/logic/confirm';
import { fmtNum, fmtSeconds } from '@/logic/format';

type PickerMode = { kind: 'add' } | { kind: 'replace'; index: number } | null;

export default function EditarPla() {
  const c = useColors();
  const { state, setDayExercises, resetPlan } = useStore();
  const dayName = useDayName();
  const { dia } = useLocalSearchParams<{ dia?: string }>();
  const [dayKey, setDayKey] = useState<DayKey>(dia && getBaseDays().some((d) => d.key === dia) ? (dia as DayKey) : 'A');
  const [editing, setEditing] = useState<number | null>(null);
  const [picker, setPicker] = useState<PickerMode>(null);
  // S'edita el pla base; en cada lloc, el que no es puga fer es canvia sol
  const exercises = (getBaseDays().find((d) => d.key === dayKey) ?? getBaseDays()[0]).exercises;
  const place = getPlace();
  const changedHere = (getDays().find((d) => d.key === dayKey)?.exercises ?? []).filter((e) => e.from);

  const save = (list: Exercise[]) => setDayExercises(dayKey, list);
  const update = (i: number, patch: Partial<Exercise>) => {
    // Si canvies sèries, repeticions o descans a mà, eixos passen a ser els valors base per als blocs següents
    const touchesBase = ['sets', 'repMin', 'repMax', 'restSec'].some((k) => k in patch);
    save(exercises.map((e, j) => (j === i ? { ...e, ...patch, ...(touchesBase ? { base: undefined } : {}) } : e)));
  };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= exercises.length) return;
    const list = [...exercises];
    [list[i], list[j]] = [list[j], list[i]];
    save(list);
    setEditing(editing === i ? j : editing === j ? i : editing);
  };
  const remove = (i: number) =>
    confirm('Llevar exercici', `Llevar «${exercises[i].name}» del ${dayName(dayKey)}? L’historial es manté.`, 'Llevar', () => {
      save(exercises.filter((_, j) => j !== i));
      setEditing(null);
    });

  const pick = (ex: Exercise) => {
    if (picker?.kind === 'replace') {
      save(exercises.map((e, j) => (j === picker.index ? replaceKeeping(e, ex) : e)));
    } else {
      save([...exercises, ex]);
    }
    setPicker(null);
  };

  return (
    <Screen>
      {place && changedHere.length > 0 && (
        <Notice tone="keep">
          {`Edites el pla de sempre. A ${place.name} ${changedHere.length === 1 ? 'es canvia sol 1 exercici' : `es canvien sols ${changedHere.length} exercicis`} d’este dia: ${changedHere.map((e) => `${getExercise(e.from!)?.name ?? e.from} → ${e.name}`).join('; ')}.`}
        </Notice>
      )}
      <Row style={{ gap: 8 }}>
        {getBaseDays().map((d) => {
          const sel = d.key === dayKey;
          return (
            <Pressable
              key={d.key}
              accessibilityRole="button"
              onPress={() => {
                setDayKey(d.key);
                setEditing(null);
                setPicker(null);
              }}
              style={{ flex: 1, padding: 10, borderRadius: 12, alignItems: 'center', backgroundColor: sel ? c.accent : c.input }}>
              <Text style={{ color: sel ? c.accentText : c.text, fontWeight: '800', fontSize: 17 }}>{d.key}</Text>
              <Text numberOfLines={1} style={{ color: sel ? c.accentText : c.textSecondary, fontSize: 12 }}>
                {dayName(d.key)}
              </Text>
            </Pressable>
          );
        })}
      </Row>
      {state.active && <Notice tone="warn">Tens un entrenament en marxa: els canvis s’aplicaran a partir del pròxim.</Notice>}

      {exercises.map((ex, i) => (
        <Card key={`${ex.id}-${i}`}>
          <Row style={{ alignItems: 'flex-start' }}>
            <Text style={{ color: c.accent, fontWeight: '800', fontSize: 18, width: 24 }}>{i + 1}</Text>
            <ExerciseThumb id={ex.id} />
            <View style={{ flex: 1 }}>
              <H2 style={{ fontSize: 16, lineHeight: 22 }}>
                {ex.superset || exercises[i - 1]?.superset ? '🔗 ' : ''}
                {ex.name}
              </H2>
              <Txt muted style={{ fontSize: 13 }}>
                {ex.sets} × {ex.repMin}–{ex.repMax}
                {ex.kind === 'time' ? ' s' : ex.perSide ? ' per costat' : ''} · descans {fmtSeconds(ex.restSec)}
                {ex.increment > 0 ? ` · +${fmtNum(ex.increment)} kg` : ''}
              </Txt>
            </View>
          </Row>
          <Row style={{ flexWrap: 'wrap', gap: 6 }}>
            <Button small variant="secondary" title="↑" disabled={i === 0} onPress={() => move(i, -1)} />
            <Button small variant="secondary" title="↓" disabled={i === exercises.length - 1} onPress={() => move(i, 1)} />
            <Button small variant={editing === i ? 'primary' : 'secondary'} title="✎ Ajustar" onPress={() => setEditing(editing === i ? null : i)} />
            <Button small variant="secondary" title="⇄ Canviar" onPress={() => setPicker({ kind: 'replace', index: i })} />
            <Button small variant="secondary" title="✕" onPress={() => remove(i)} />
            {i < exercises.length - 1 && (
              <Toggle label="🔗 Superserie amb el següent" value={!!ex.superset} onChange={(v) => update(i, { superset: v })} />
            )}
          </Row>
          {picker?.kind === 'replace' && picker.index === i && (
            <ExercisePicker
              title={`Canviar «${ex.name}» per…`}
              exclude={exercises.map((e) => e.id)}
              onPick={pick}
              onCancel={() => setPicker(null)}
            />
          )}
          {editing === i && <ExerciseEditor ex={ex} onChange={(patch) => update(i, patch)} />}
        </Card>
      ))}

      {picker?.kind === 'add' ? (
        <ExercisePicker title="Afegir exercici" exclude={exercises.map((e) => e.id)} onPick={pick} onCancel={() => setPicker(null)} />
      ) : (
        <Button title={`+ Afegir exercici al ${dayName(dayKey)}`} onPress={() => setPicker({ kind: 'add' })} />
      )}

      <Card>
        <Label>Pla original</Label>
        <Txt muted style={{ fontSize: 13 }}>
          Torna als exercicis del pla del mes 1 en tots els dies. L’historial i els noms dels dies no es toquen.
        </Txt>
        <Button
          variant="secondary"
          title="Restaurar el pla original"
          disabled={!state.customDays}
          onPress={() => confirm('Restaurar el pla', 'Es desfaran tots els canvis de l’editor.', 'Restaurar', resetPlan)}
        />
      </Card>
    </Screen>
  );
}

const LOADS: LoadType[] = ['barra', 'manuelles', 'maquina', 'corporal'];
const LOAD_SHORT: Record<LoadType, string> = { barra: 'Barra', manuelles: 'Manuelles', maquina: 'Màquina', corporal: 'Corporal' };

function ExerciseEditor({ ex, onChange }: { ex: Exercise; onChange: (patch: Partial<Exercise>) => void }) {
  const c = useColors();
  const unit = ex.kind === 'time' ? 's' : 'reps';
  return (
    <View style={{ gap: 10, paddingTop: 6, borderTopWidth: 1, borderColor: c.border }}>
      <TextInput
        accessibilityLabel="Nom de l’exercici"
        value={ex.name}
        onChangeText={(t) => onChange({ name: t })}
        placeholder="Nom"
        placeholderTextColor={c.textSecondary}
        style={{ height: 44, borderRadius: 10, paddingHorizontal: 12, fontSize: 16, color: c.text, backgroundColor: c.input }}
      />
      <Stepper label="Sèries" value={ex.sets} min={1} max={10} step={1} onChange={(v) => onChange({ sets: v })} />
      <Stepper
        label={`Mínim (${unit})`}
        value={ex.repMin}
        min={1}
        max={ex.repMax}
        step={ex.kind === 'time' ? 5 : 1}
        onChange={(v) => onChange({ repMin: v })}
      />
      <Stepper
        label={`Màxim (${unit})`}
        value={ex.repMax}
        min={ex.repMin}
        max={ex.kind === 'time' ? 300 : 50}
        step={ex.kind === 'time' ? 5 : 1}
        onChange={(v) => onChange({ repMax: v })}
      />
      <Stepper label="Descans" value={ex.restSec} min={15} max={600} step={15} format={fmtSeconds} onChange={(v) => onChange({ restSec: v })} />
      <Stepper
        label="Pujar pes de"
        value={ex.increment}
        min={0}
        max={20}
        step={0.5}
        format={(v) => `${fmtNum(v)} kg`}
        onChange={(v) => onChange({ increment: v })}
      />
      <Txt muted style={{ fontSize: 13 }}>Material ({LOAD_LABEL[ex.load]})</Txt>
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>
        {LOADS.map((l) => (
          <Toggle key={l} label={LOAD_SHORT[l]} value={ex.load === l} onChange={() => onChange({ load: l })} />
        ))}
      </Row>
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>
        <Toggle
          label="Per temps (segons)"
          value={ex.kind === 'time'}
          onChange={(v) => onChange(v ? { kind: 'time', repMin: 30, repMax: 45 } : { kind: 'reps', repMin: 8, repMax: 12 })}
        />
        <Toggle label="Per costat" value={!!ex.perSide} onChange={(v) => onChange({ perSide: v })} />
        <Toggle label="Es retalla amb pressa" value={!!ex.accessory} onChange={(v) => onChange({ accessory: v })} />
      </Row>
    </View>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  step,
  format = (v) => fmtNum(v),
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
}) {
  const c = useColors();
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v * 100) / 100)));
  return (
    <Row>
      <Txt style={{ flex: 1 }}>{label}</Txt>
      <Button small variant="secondary" title="−" disabled={value <= min} onPress={() => set(value - step)} />
      <Text style={{ color: c.text, fontSize: 18, fontWeight: '800', minWidth: 70, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
        {format(value)}
      </Text>
      <Button small variant="secondary" title="+" disabled={value >= max} onPress={() => set(value + step)} />
    </Row>
  );
}
