// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { ExerciseThumb } from '@/components/exercise-image';
import { Button, Card, Label, Row, Screen, Toggle, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { catalog, getDays, LOAD_LABEL, MUSCLES, muscleOf, type Muscle } from '@/data/plan';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Repositori de tots els exercicis: per a veure com es fan sense començar la sessió. */
export default function Exercicis() {
  const c = useColors();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [onlyPlan, setOnlyPlan] = useState(false);

  const planDay = new Map<string, string[]>();
  for (const d of getDays()) for (const e of d.exercises) planDay.set(e.id, [...(planDay.get(e.id) ?? []), d.key]);
  const all = [...getDays().flatMap((d) => d.exercises), ...catalog()].filter((e, i, arr) => arr.findIndex((x) => x.id === e.id) === i);
  const list = all.filter(
    (e) => (!q || norm(e.name).includes(norm(q))) && (!muscle || muscleOf(e.id) === muscle) && (!onlyPlan || planDay.has(e.id)),
  );
  const groups = MUSCLES.map((m) => ({ m, items: list.filter((e) => muscleOf(e.id) === m) }))
    .concat([{ m: 'Altres' as Muscle, items: list.filter((e) => !muscleOf(e.id)) }])
    .filter((g) => g.items.length > 0);

  return (
    <Screen>
      <TextInput
        accessibilityLabel="Buscar exercici"
        value={q}
        onChangeText={setQ}
        placeholder="Busca (p. ex. rem, curl, esquat…)"
        placeholderTextColor={c.textSecondary}
        style={{ color: c.text, backgroundColor: c.card, borderRadius: 12, padding: 12, fontSize: 16, borderWidth: 1, borderColor: c.border }}
      />
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>
        <Toggle label="Només el meu pla" value={onlyPlan} onChange={setOnlyPlan} />
        {MUSCLES.map((m) => (
          <Toggle key={m} label={m} value={muscle === m} onChange={(v) => setMuscle(v ? m : null)} />
        ))}
      </Row>
      <Button variant="secondary" title="+ Crear un exercici propi" onPress={() => router.push('/exercicis/nou')} />
      <Txt muted style={{ fontSize: 13 }}>
        {list.length} exercicis. Toca’n un per a veure com es fa.
      </Txt>
      {groups.map((g) => (
        <Card key={g.m}>
          <Label>{g.m}</Label>
          {g.items.map((e) => (
            <Pressable
              key={e.id}
              accessibilityRole="button"
              accessibilityLabel={`Veure com es fa ${e.name}`}
              onPress={() => router.push({ pathname: '/exercicis/[id]', params: { id: e.id } })}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                paddingVertical: 6,
                borderTopWidth: 1,
                borderColor: c.border,
                opacity: pressed ? 0.6 : 1,
              })}>
              <ExerciseThumb id={e.id} size={48} />
              <View style={{ flex: 1 }}>
                <Txt numberOfLines={2}>{e.name}</Txt>
                <Txt muted style={{ fontSize: 12 }}>
                  {e.id.startsWith('custom-') ? 'propi · ' : ''}
                  {LOAD_LABEL[e.load]}
                  {planDay.has(e.id) ? ` · en el pla: dia ${planDay.get(e.id)!.join(', ')}` : ''}
                </Txt>
              </View>
              <Txt muted>›</Txt>
            </Pressable>
          ))}
        </Card>
      ))}
    </Screen>
  );
}
