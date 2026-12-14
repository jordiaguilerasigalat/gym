// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Button, Card, H2, Label, Row, Toggle, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { ExerciseThumb } from './exercise-image';
import { canDo, type Place } from '@/data/equipment';
import { catalog, MUSCLES, muscleOf, type Exercise, type LoadType, type Muscle } from '@/data/plan';

const LOADS: { key: LoadType; label: string }[] = [
  { key: 'barra', label: 'Barra' },
  { key: 'manuelles', label: 'Manuelles' },
  { key: 'maquina', label: 'Màquina/politja' },
  { key: 'corporal', label: 'Pes corporal' },
];

/** Llista per a triar un exercici (agrupat per múscul) o crear-ne un de nou. */
export function ExercisePicker({
  title,
  exclude,
  onPick,
  onCancel,
  place,
  muscle: first,
}: {
  title: string;
  exclude: string[];
  onPick: (ex: Exercise) => void;
  onCancel: () => void;
  /** On entrenes: només es mostren els exercicis que es poden fer amb el material d'ací (els altres, si els demanes) */
  place?: Place | null;
  /** Múscul de l'exercici que canvies: va primer */
  muscle?: Muscle | null;
}) {
  const c = useColors();
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [muscle, setMuscle] = useState<Muscle>('Pit');
  const [load, setLoad] = useState<LoadType>('maquina');
  const [timed, setTimed] = useState(false);

  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const [showAll, setShowAll] = useState(false);
  const found = catalog().filter((e) => !exclude.includes(e.id) && (!q || norm(e.name).includes(norm(q))));
  const list = place && !showAll ? found.filter((e) => canDo(e.id, place)) : found;
  const hidden = found.length - list.length;
  const muscles = first ? [first, ...MUSCLES.filter((m) => m !== first)] : MUSCLES;

  const create = () => {
    const n = name.trim();
    if (!n) return;
    onPick({
      id: `custom-${Date.now().toString(36)}`,
      name: n,
      muscle,
      load,
      kind: timed ? 'time' : 'reps',
      sets: 3,
      repMin: timed ? 30 : load === 'barra' ? 6 : 8,
      repMax: timed ? 45 : load === 'barra' ? 8 : 12,
      restSec: load === 'barra' ? 120 : 90,
      increment: load === 'manuelles' ? 1 : load === 'corporal' ? 0 : 2.5,
      start: 'Tanteja amb un pes còmode',
      warmup: [],
    });
  };

  return (
    <Card style={{ borderColor: c.accent, borderWidth: 1.5 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <H2>{title}</H2>
        <Button small variant="ghost" title="Tancar" onPress={onCancel} />
      </Row>

      {creating ? (
        <View style={{ gap: 8 }}>
          <Label>Exercici nou</Label>
          <TextInput
            accessibilityLabel="Nom de l’exercici"
            value={name}
            onChangeText={setName}
            placeholder="Nom de l’exercici"
            placeholderTextColor={c.textSecondary}
            style={{ height: 46, borderRadius: 10, paddingHorizontal: 12, fontSize: 16, color: c.text, backgroundColor: c.input }}
          />
          <Txt muted style={{ fontSize: 13 }}>Múscul principal</Txt>
          <Row style={{ flexWrap: 'wrap', gap: 6 }}>
            {MUSCLES.map((m) => (
              <Toggle key={m} label={m} value={muscle === m} onChange={() => setMuscle(m)} />
            ))}
          </Row>
          <Txt muted style={{ fontSize: 13 }}>Material</Txt>
          <Row style={{ flexWrap: 'wrap', gap: 6 }}>
            {LOADS.map((l) => (
              <Toggle key={l.key} label={l.label} value={load === l.key} onChange={() => setLoad(l.key)} />
            ))}
          </Row>
          <Toggle label="Es fa per temps (segons)" value={timed} onChange={setTimed} />
          <Row>
            <Button style={{ flex: 1 }} title="Crear i afegir" disabled={!name.trim()} onPress={create} />
            <Button style={{ flex: 1 }} variant="secondary" title="Arrere" onPress={() => setCreating(false)} />
          </Row>
        </View>
      ) : (
        <>
          <TextInput
            accessibilityLabel="Buscar exercici"
            value={q}
            onChangeText={setQ}
            placeholder="Busca (p. ex. rem, curl, esquat…)"
            placeholderTextColor={c.textSecondary}
            style={{ height: 44, borderRadius: 10, paddingHorizontal: 12, fontSize: 16, color: c.text, backgroundColor: c.input }}
          />
          <Button variant="secondary" title="+ Crear un exercici nou" onPress={() => setCreating(true)} />
          {place && (hidden > 0 || showAll) && (
            <Toggle
              label={showAll ? `Mostrant també els que no es poden fer a ${place.name}` : `Només ${place.emoji} ${place.name} · mostrar també els altres (${hidden})`}
              value={showAll}
              onChange={setShowAll}
            />
          )}
          {muscles.map((m) => {
            const items = list.filter((e) => (muscleOf(e.id) ?? 'Abdomen') === m);
            if (!items.length) return null;
            // Separació entre el múscul de l'exercici que canvies i la resta
            const firstOther = !!first && m !== first && muscles.slice(0, muscles.indexOf(m)).every((x) => x === first || !list.some((e) => (muscleOf(e.id) ?? 'Abdomen') === x));
            return (
              <View key={m} style={{ gap: 2 }}>
                {firstOther && (
                  <View style={{ marginTop: 14, marginBottom: 6, gap: 8 }}>
                    <View style={{ height: 3, borderRadius: 2, backgroundColor: c.border }} />
                    <Txt muted style={{ fontSize: 13, fontWeight: '700', textAlign: 'center' }}>Altres músculs</Txt>
                  </View>
                )}
                <Label>{m === first ? `${m} · el mateix múscul` : m}</Label>
                {items.map((e) => (
                  <Pressable
                    key={e.id}
                    accessibilityRole="button"
                    onPress={() => onPick(e)}
                    style={({ pressed }) => ({
                      paddingVertical: 9,
                      borderTopWidth: 1,
                      borderColor: c.border,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      opacity: pressed ? 0.6 : 1,
                    })}>
                    <ExerciseThumb id={e.id} size={46} />
                    <View style={{ flex: 1 }}>
                      <Txt>{e.name}</Txt>
                      {place && showAll && !canDo(e.id, place) && <Txt style={{ fontSize: 12, color: c.warning }}>{`No es pot fer a ${place.name}`}</Txt>}
                      <Txt muted style={{ fontSize: 12 }}>
                        {e.sets} × {e.repMin}–{e.repMax}
                        {e.kind === 'time' ? ' s' : ''}
                      </Txt>
                    </View>
                    <Text style={{ color: c.accent, fontWeight: '800', fontSize: 20 }}>+</Text>
                  </Pressable>
                ))}
              </View>
            );
          })}
          {list.length === 0 && hidden > 0 && <Txt muted>{`N’hi ha ${hidden} amb eixe nom, però no es poden fer a ${place?.name ?? 'ací'}.`}</Txt>}
          {list.length === 0 && hidden === 0 && <Txt muted>No n’hi ha cap amb eixe nom. Crea’l com a exercici nou.</Txt>}
        </>
      )}
    </Card>
  );
}
