// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { Button, Card, H2, Label, Notice, Row, Screen, Toggle, Txt } from '@/components/ui';
import { Spacing, useColors } from '@/constants/theme';
import { adaptToPlace, alternatePick, catalog, getBaseDays, getExercise, muscleOf, type Exercise } from '@/data/plan';
import { ALL_EQUIPMENT, alternativesFor, canDo, EQUIPMENT, type EquipId, type Place } from '@/data/equipment';
import { useStore } from '@/data/store';
import { confirm } from '@/logic/confirm';
import { fmtNum, parseNum } from '@/logic/format';

const EMOJIS = ['🏋️', '🏠', '🏢', '🏖️', '🌳', '⭐'];
const GROUPS = [...new Set(EQUIPMENT.map((e) => e.group))];

/** Llocs on entrenes (gimnàs, casa...) i el material que hi ha en cada un. */
export default function Llocs() {
  const c = useColors();
  const { state, savePlace, deletePlace, setPlace, setPlaceSwap, setPlaceAlternate } = useStore();
  const [editId, setEditId] = useState(state.placeId);
  const place = state.places.find((p) => p.id === editId) ?? state.places[0];
  const [maxText, setMaxText] = useState<string | null>(null);
  const [barText, setBarText] = useState<string | null>(null);
  const [openEx, setOpenEx] = useState<string | null>(null);
  const [altSel, setAltSel] = useState<string[] | null>(null);
  const [news, setNews] = useState<{ label: string; items: string[] } | null>(null);

  const update = (patch: Partial<Place>) => savePlace({ ...place, ...patch });
  // Exercicis del pla (sense repetir) amb com es fan en este lloc
  const planIn = (p: Place) => {
    const out: { base: Exercise; now: Exercise; day: string }[] = [];
    for (const d of getBaseDays()) {
      const adapted = adaptToPlace(d.exercises, p);
      d.exercises.forEach((b, i) => {
        if (!out.some((o) => o.base.id === b.id)) out.push({ base: b, now: adapted[i], day: d.key });
      });
    }
    return out;
  };
  const toggleEquip = (id: EquipId, on: boolean) => {
    const next = { ...place, equipment: on ? [...place.equipment, id] : place.equipment.filter((e) => e !== id) };
    // Material nou: què canvia en el pla i què s'hi pot fer ara
    if (on) {
      const before = planIn(place);
      const changed = planIn(next)
        .filter((x, i) => x.now.id !== before[i]?.now.id)
        .map((x) => `${before.find((b) => b.base.id === x.base.id)?.now.name ?? x.base.name} → ${x.now.name}`);
      const label = EQUIPMENT.find((e) => e.id === id)?.label ?? id;
      const fresh = catalog().filter((e) => !canDo(e.id, place) && canDo(e.id, next)).length;
      setNews({
        label,
        items: [
          ...changed,
          ...(fresh ? [`Hi ha ${fresh} ${fresh === 1 ? 'exercici nou' : 'exercicis nous'} que pots triar o alternar ací baix (toca qualsevol exercici del pla).`] : []),
        ],
      });
    } else setNews(null);
    savePlace(next);
  };

  const all = catalog();
  const plan = planIn(place);
  const optionsFor = (b: Exercise) => {
    const list = [...(canDo(b.id, place) ? [b] : []), ...alternativesFor(b, place, all, muscleOf)];
    return list.filter((e, i) => list.findIndex((x) => x.id === e.id) === i).slice(0, 6);
  };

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
  const total = getBaseDays().reduce((n, d) => n + d.exercises.length, 0);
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
        {place.equipment.includes('barra') && (
          <View style={{ gap: 4 }}>
            <Label>Barra: pes màxim amb tots els discos (kg)</Label>
            <TextInput
              accessibilityLabel="Pes màxim de la barra"
              value={barText ?? (place.maxBarbell != null ? fmtNum(place.maxBarbell) : '')}
              onChangeText={(t) => {
                setBarText(t);
                const n = parseNum(t);
                update({ maxBarbell: n && n > 0 ? n : null });
              }}
              keyboardType="decimal-pad"
              inputMode="decimal"
              placeholder="Sense límit"
              placeholderTextColor={c.textSecondary}
              style={{ color: c.text, backgroundColor: c.input, borderRadius: 10, padding: 12, fontSize: 16 }}
            />
            <Txt muted style={{ fontSize: 12 }}>Barra + tots els discos que tens. Els pesos proposats no passaran d’ací.</Txt>
          </View>
        )}
        {news && (
          <Notice tone="up">
            {[`Amb «${news.label}»:`, ...(news.items.length ? news.items.map((t) => `• ${t}`) : ['• El pla no canvia, però ho tens marcat per a quan ho necessites.'])].join('\n')}
          </Notice>
        )}
      </Card>

      <Card>
        <H2>{`El pla a ${place.name}`}</H2>
        <Txt muted style={{ fontSize: 13 }}>{`${total - changes.length} de ${total} exercicis del pla es fan igual. Hi pots fer ${doable} exercicis de la llista.`}</Txt>
        <Txt muted style={{ fontSize: 13 }}>
          Toca un exercici per a triar com el fas ací, o per a alternar diverses variants (una cada sessió: per exemple, un dia amb barra i l’altre amb manuelles).
        </Txt>
        {plan.map(({ base, now, day }) => {
          const alt = place.alternate?.[base.id];
          const open = openEx === base.id;
          const opts = open ? optionsFor(base) : [];
          const sel = altSel ?? alt ?? null;
          const chosen = !!place.swaps[base.id] || !!alt;
          return (
            <View key={base.id} style={{ gap: 6 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Triar com es fa ${base.name} a ${place.name}`}
                onPress={() => {
                  setOpenEx(open ? null : base.id);
                  setAltSel(null);
                }}
                style={({ pressed }) => ({ flexDirection: 'row', gap: 8, alignItems: 'center', opacity: pressed ? 0.6 : 1 })}>
                <Txt muted style={{ width: 18, fontSize: 13 }}>{day}</Txt>
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontSize: 14, fontWeight: now.id !== base.id || alt ? '700' : '400' }}>
                    {alt ? '🔁 ' : now.id !== base.id ? '⇄ ' : ''}
                    {alt ? alt.map((id) => getExercise(id)?.name ?? id).join(' / ') : now.name}
                  </Txt>
                  {(now.id !== base.id || alt) && (
                    <Txt muted style={{ fontSize: 12 }}>
                      {`${alt ? `Alternant · la pròxima: ${getExercise(alternatePick(place, base.id) ?? '')?.name ?? now.name}` : `En lloc de ${base.name}`}${chosen ? ' · triat per tu' : ''}`}
                    </Txt>
                  )}
                </View>
                <Txt muted>{open ? '⌃' : '›'}</Txt>
              </Pressable>
              {open && (
                <View style={{ gap: 6, padding: Spacing.sm, borderRadius: 12, backgroundColor: c.input }}>
                  <Row style={{ flexWrap: 'wrap', gap: 6 }}>
                    <Toggle label="Fer-ne sempre un" value={sel == null} onChange={() => { setAltSel(null); if (alt) setPlaceAlternate(place.id, base.id, null); }} />
                    <Toggle label="🔁 Alternar-ne diversos" value={sel != null} onChange={() => setAltSel(alt ?? [now.id])} />
                  </Row>
                  {opts.map((o) => {
                    const on = sel ? sel.includes(o.id) : now.id === o.id;
                    return (
                      <Toggle
                        key={o.id}
                        label={`${o.name}${o.id === base.id ? ' (el del pla)' : ''}`}
                        value={on}
                        onChange={() => {
                          if (sel) {
                            const nextSel = on ? sel.filter((x) => x !== o.id) : [...sel, o.id];
                            setAltSel(nextSel);
                            setPlaceAlternate(place.id, base.id, nextSel.length >= 2 ? nextSel : null);
                          } else setPlaceSwap(place.id, base.id, o.id === base.id ? null : o.id);
                        }}
                      />
                    );
                  })}
                  {sel && sel.length < 2 && <Txt muted style={{ fontSize: 12 }}>Tria’n almenys 2 per a alternar-los.</Txt>}
                  {sel && sel.length >= 2 && (
                    <Txt muted style={{ fontSize: 12 }}>Cada sessió et posarà el que fa més temps que no fas. Cada variant porta el seu propi progrés de pes.</Txt>
                  )}
                  {chosen && (
                    <Button
                      small
                      variant="ghost"
                      title="Tornar a l’automàtic"
                      onPress={() => {
                        setAltSel(null);
                        setPlaceAlternate(place.id, base.id, null);
                        setPlaceSwap(place.id, base.id, null);
                      }}
                    />
                  )}
                </View>
              )}
            </View>
          );
        })}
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
