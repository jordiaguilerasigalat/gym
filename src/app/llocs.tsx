// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Button, Card, H2, Label, Notice, Row, Screen, Toggle, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { adaptToPlace, catalog, getBaseDays, getExercise } from '@/data/plan';
import { ALL_EQUIPMENT, EQUIPMENT, type EquipId, type Place } from '@/data/equipment';
import { useStore } from '@/data/store';
import { confirm } from '@/logic/confirm';
import { fmtNum, parseNum } from '@/logic/format';

const EMOJIS = ['🏋️', '🏠', '🏢', '🏖️', '🌳', '⭐'];
const GROUPS = [...new Set(EQUIPMENT.map((e) => e.group))];

/** Llocs on entrenes (gimnàs, casa...) i el material que hi ha en cada un. */
export default function Llocs() {
  const c = useColors();
  const { state, savePlace, deletePlace, setPlace, setPlaceSwap } = useStore();
  const [editId, setEditId] = useState(state.placeId);
  const place = state.places.find((p) => p.id === editId) ?? state.places[0];
  const [maxText, setMaxText] = useState<string | null>(null);

  const update = (patch: Partial<Place>) => savePlace({ ...place, ...patch });
  const toggleEquip = (id: EquipId, on: boolean) =>
    update({ equipment: on ? [...place.equipment, id] : place.equipment.filter((e) => e !== id) });

  const addPlace = () => {
    const id = `lloc-${Date.now().toString(36)}`;
    savePlace({ id, name: 'Gimnàs nou', emoji: '🏢', equipment: ALL_EQUIPMENT, maxDumbbell: null, swaps: {} });
    setEditId(id);
    setMaxText(null);
  };

  // Com queda el pla en este lloc
  const changes = getBaseDays().flatMap((d) =>
    adaptToPlace(d.exercises, place)
      .filter((e) => e.from)
      .map((e) => ({ day: d.key, from: e.from!, to: e })),
  );
  const unique = changes.filter((ch, i) => changes.findIndex((x) => x.from === ch.from) === i);
  const total = getBaseDays().reduce((n, d) => n + d.exercises.length, 0);
  const all = catalog();
  const doable = all.filter((e) => adaptToPlace([e], place)[0].id === e.id).length;

  return (
    <Screen>
      <Card>
        <H2>Llocs d’entrenament</H2>
        <Txt muted style={{ fontSize: 14 }}>
          Marca el material que hi ha en cada lloc. Quan entrenes en un lloc, els exercicis que no s’hi poden fer es canvien sols per uns
          altres que treballen els mateixos músculs (com ho faria un entrenador). El pla de sempre no es toca.
        </Txt>
        <Row style={{ flexWrap: 'wrap', gap: 6 }}>
          {state.places.map((p) => (
            <Toggle
              key={p.id}
              label={`${p.emoji} ${p.name}${p.id === state.placeId ? ' ✓' : ''}`}
              value={p.id === place.id}
              onChange={() => {
                setEditId(p.id);
                setMaxText(null);
              }}
            />
          ))}
          <Toggle label="＋ Afegir lloc" value={false} onChange={addPlace} />
        </Row>
        {place.id !== state.placeId && (
          <Button small variant="secondary" title={`Entrenar ara a ${place.name}`} onPress={() => setPlace(place.id)} />
        )}
      </Card>

      <Card>
        <Label>Nom</Label>
        <TextInput
          accessibilityLabel="Nom del lloc"
          value={place.name}
          onChangeText={(t) => update({ name: t })}
          style={{ color: c.text, backgroundColor: c.input, borderRadius: 10, padding: 12, fontSize: 16 }}
        />
        <Row style={{ gap: 6, flexWrap: 'wrap' }}>
          {EMOJIS.map((e) => (
            <Toggle key={e} label={e} value={place.emoji === e} onChange={() => update({ emoji: e })} />
          ))}
        </Row>

        {GROUPS.map((g) => (
          <View key={g} style={{ gap: 6 }}>
            <Label>{g}</Label>
            <Row style={{ flexWrap: 'wrap', gap: 6 }}>
              {EQUIPMENT.filter((e) => e.group === g).map((e) => (
                <Toggle key={e.id} label={e.label} value={place.equipment.includes(e.id)} onChange={(v) => toggleEquip(e.id, v)} />
              ))}
            </Row>
          </View>
        ))}
        <Row style={{ gap: 6 }}>
          <Button small variant="ghost" title="Marcar-ho tot" onPress={() => update({ equipment: ALL_EQUIPMENT })} />
          <Button small variant="ghost" title="Desmarcar-ho tot" onPress={() => update({ equipment: [] })} />
        </Row>

        {place.equipment.includes('manuelles') && (
          <View style={{ gap: 4 }}>
            <Label>Manuelles: pes màxim per mà (kg)</Label>
            <TextInput
              accessibilityLabel="Pes màxim de les manuelles"
              value={maxText ?? (place.maxDumbbell != null ? fmtNum(place.maxDumbbell) : '')}
              onChangeText={(t) => {
                setMaxText(t);
                const n = parseNum(t);
                update({ maxDumbbell: n && n > 0 ? n : null });
              }}
              keyboardType="decimal-pad"
              inputMode="decimal"
              placeholder="Sense límit"
              placeholderTextColor={c.textSecondary}
              style={{ color: c.text, backgroundColor: c.input, borderRadius: 10, padding: 12, fontSize: 16 }}
            />
            <Txt muted style={{ fontSize: 12 }}>
              Quan arribes a este pes, l’app et proposa més repeticions i fer-les més lentes, i després una variant més difícil.
            </Txt>
          </View>
        )}
      </Card>

      <Card>
        <H2>{`El pla a ${place.name}`}</H2>
        <Txt muted style={{ fontSize: 13 }}>{`${total - changes.length} de ${total} exercicis del pla es fan igual. Hi pots fer ${doable} exercicis de la llista.`}</Txt>
        {unique.length === 0 ? (
          <Notice tone="up">Es pot fer tot el pla tal com està.</Notice>
        ) : (
          unique.map((ch) => (
            <Row key={ch.from} style={{ justifyContent: 'space-between' }}>
              <Txt style={{ flex: 1, fontSize: 14 }}>
                {getExercise(ch.from)?.name ?? ch.from} → <Txt style={{ fontWeight: '700', fontSize: 14 }}>{ch.to.name}</Txt>
                {place.swaps[ch.from] ? ' (triat per tu)' : ''}
              </Txt>
              {place.swaps[ch.from] && (
                <Button small variant="ghost" title="Desfer" onPress={() => setPlaceSwap(place.id, ch.from, null)} />
              )}
            </Row>
          ))
        )}
        <Txt muted style={{ fontSize: 12 }}>
          Per a triar un altre canvi: mentre entrenes, «⇄ Canviar exercici» → «Sempre a {place.name}».
        </Txt>
      </Card>

      {state.places.length > 1 && (
        <Button
          variant="ghost"
          title={`Esborrar «${place.name}»`}
          onPress={() =>
            confirm('Esborrar lloc', `S’esborrarà «${place.name}» i el seu material. Els entrenaments no s’esborren.`, 'Esborrar', () => {
              deletePlace(place.id);
              setEditId(state.places.find((p) => p.id !== place.id)!.id);
            })
          }
        />
      )}
    </Screen>
  );
}
