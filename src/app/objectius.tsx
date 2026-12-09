// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Button, Card, H2, Label, Notice, Row, Screen, Toggle, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { getDays, getExercise } from '@/data/plan';
import { useStore } from '@/data/store';
import type { Goal, GoalKind } from '@/data/types';
import { confirm } from '@/logic/confirm';
import { localDateKey } from '@/logic/dates';
import { fmtNum } from '@/logic/format';
import { GOAL_LABEL, GOAL_UNIT, goalProgress, goalValue } from '@/logic/goals';

const KINDS: GoalKind[] = ['lift', 'bodyweight', 'waist', 'walkKm'];
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const parse = (t: string) => {
  const n = parseFloat(t.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
};

export default function Objectius() {
  const c = useColors();
  const { state, saveGoal, deleteGoal } = useStore();
  const today = localDateKey(new Date());
  const [kind, setKind] = useState<GoalKind>('lift');
  const mains = getDays()
    .flatMap((d) => d.exercises)
    .filter((e, i, all) => !e.accessory && e.kind === 'reps' && e.load !== 'corporal' && all.findIndex((x) => x.id === e.id) === i);
  const [exId, setExId] = useState<string>(mains[0]?.id ?? '');
  const [target, setTarget] = useState('');
  const current = goalValue(kind, state, today, exId);

  const add = () => {
    const t = parse(target);
    if (t == null) return;
    saveGoal({ id: newId(), kind, exerciseId: kind === 'lift' ? exId : undefined, target: t, start: current, createdAt: today });
    setTarget('');
  };

  const nameOf = (g: Goal) => (g.kind === 'lift' ? (getExercise(g.exerciseId ?? '')?.name ?? 'Exercici') : GOAL_LABEL[g.kind]);

  return (
    <Screen>
      {state.goals.length === 0 && (
        <Card>
          <H2>🎯 Els teus objectius</H2>
          <Txt muted>Posa’t una meta concreta (100 kg d’esquat, 82 kg de pes, 90 cm de cintura…) i veuràs quant et falta.</Txt>
        </Card>
      )}

      {state.goals.map((g) => {
        const cur = goalValue(g.kind, state, today, g.exerciseId);
        const p = goalProgress(g, cur);
        const unit = GOAL_UNIT[g.kind];
        return (
          <Card key={g.id}>
            <Row style={{ justifyContent: 'space-between' }}>
              <H2 style={{ flex: 1 }}>{nameOf(g)}</H2>
              <Txt style={{ fontWeight: '800', color: p >= 1 ? c.success : c.text }}>{p >= 1 ? '🎉 Fet!' : `${Math.round(p * 100)} %`}</Txt>
            </Row>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: c.input, overflow: 'hidden' }}>
              <View style={{ width: `${p * 100}%`, height: '100%', backgroundColor: p >= 1 ? c.success : c.accent }} />
            </View>
            <Txt muted style={{ fontSize: 13 }}>
              {`Ara: ${cur != null ? `${fmtNum(cur)} ${unit}` : 'sense dades'} · objectiu: ${fmtNum(g.target)} ${unit}`}
              {g.start != null ? ` · començares en ${fmtNum(g.start)} ${unit}` : ''}
              {g.kind === 'walkKm' ? ' (últims 7 dies)' : g.kind === 'bodyweight' ? ' (mitjana de 7 dies)' : g.kind === 'lift' ? ' (millor sèrie de treball)' : ''}
            </Txt>
            <Row>
              <Button
                small
                variant="ghost"
                title="Esborrar"
                onPress={() => confirm('Esborrar objectiu', nameOf(g), 'Esborrar', () => deleteGoal(g.id))}
              />
            </Row>
          </Card>
        );
      })}

      <Card>
        <H2>Afegir un objectiu</H2>
        <Row style={{ flexWrap: 'wrap', gap: 6 }}>
          {KINDS.map((k) => (
            <Toggle key={k} label={GOAL_LABEL[k]} value={kind === k} onChange={() => setKind(k)} />
          ))}
        </Row>
        {kind === 'lift' && (
          <>
            <Label>Exercici</Label>
            <Row style={{ flexWrap: 'wrap', gap: 6 }}>
              {mains.map((e) => (
                <Toggle key={e.id} label={e.name} value={exId === e.id} onChange={() => setExId(e.id)} />
              ))}
            </Row>
          </>
        )}
        <Txt muted style={{ fontSize: 13 }}>Ara: {current != null ? `${fmtNum(current)} ${GOAL_UNIT[kind]}` : 'encara sense dades'}</Txt>
        <Label>{`Objectiu (${GOAL_UNIT[kind]})`}</Label>
        <TextInput
          accessibilityLabel="Objectiu"
          value={target}
          onChangeText={(t) => setTarget(t.replace(/[^0-9.,]/g, ''))}
          keyboardType="decimal-pad"
          inputMode="decimal"
          placeholder="—"
          placeholderTextColor={c.textSecondary}
          style={{ height: 46, borderRadius: 10, paddingHorizontal: 12, fontSize: 18, fontWeight: '600', color: c.text, backgroundColor: c.input }}
        />
        {kind === 'bodyweight' && current != null && parse(target) != null && current - parse(target)! > 0 && (
          <Notice tone="keep">
            {`A un ritme sa (0,3–0,5 kg per setmana) són unes ${Math.ceil((current - parse(target)!) / 0.5)}–${Math.ceil((current - parse(target)!) / 0.3)} setmanes.`}
          </Notice>
        )}
        <Button title="Afegir objectiu" disabled={parse(target) == null || (kind === 'lift' && !exId)} onPress={add} />
      </Card>
    </Screen>
  );
}
