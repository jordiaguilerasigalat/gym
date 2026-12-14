'use no memo';
// Peces de la pantalla d'inici.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ExerciseThumb } from '@/components/exercise-image';
import { Button, Row, Txt } from '@/components/ui';
import { Spacing, useColors } from '@/constants/theme';
import { getDays, type DayKey, type Exercise } from '@/data/plan';
import { useDayName, useStore } from '@/data/store';
import type { planTodayInfo } from '@/data/today';
import { lastLogs, suggestFor } from '@/logic/progression';
import { fmtMinutes } from '@/logic/time';

/** Els dies del pla (A, B, C…) per a triar quin fer hui. */
export function DayPicker({ value, onPick }: { value: DayKey; onPick: (k: DayKey) => void }) {
  const c = useColors();
  const dayName = useDayName();
  const dayKey = value;
  const setPicked = onPick;
  return (
    <Row style={{ gap: Spacing.sm, alignItems: 'stretch' }}>
      {getDays().map((d) => {
        const sel = d.key === dayKey;
        return (
          <Pressable
            key={d.key}
            accessibilityRole="button"
            onPress={() => setPicked(d.key)}
            style={{
              flex: 1,
              paddingVertical: 10,
              paddingHorizontal: 6,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: sel ? c.accent : c.input,
            }}>
            <Text style={{ color: sel ? c.accentText : c.text, fontWeight: '800', fontSize: 18 }}>{d.key}</Text>
            <Text
              numberOfLines={2}
              style={{ color: sel ? c.accentText : c.textSecondary, fontSize: 12, textAlign: 'center' }}>
              {dayName(d.key)}
            </Text>
          </Pressable>
        );
      })}
    </Row>
  );
}

/** La llista d'exercicis de la sessió, amb sèries, rang i pes proposat. Toca'n un per a veure com es fa. */
export function SessionExercises({ list, planned }: { list: Exercise[]; planned: Map<string, ReturnType<typeof planTodayInfo>['items'][number]> }) {
  const { state } = useStore();
  const listEx = list;
  const plannedOf = planned;
  return (
    <View style={{ gap: 6 }}>
      {listEx.map((ex, i) => {
        const s = suggestFor(ex, lastLogs(state.workouts, ex.id));
        const plan = plannedOf.get(ex.id);
        const out = !!plan?.dropped;
        const sets = plan && !out ? plan.sets : ex.sets;
        return (
          <Pressable
            key={ex.id}
            accessibilityRole="button"
            accessibilityLabel={`Veure com es fa ${ex.name}`}
            onPress={() => router.push({ pathname: '/exercicis/[id]', params: { id: ex.id } })}
            style={({ pressed }) => ({ flexDirection: 'row', gap: 8, alignItems: 'center', opacity: pressed ? 0.6 : 1 })}>
            <Txt muted style={{ width: 18 }}>{i + 1}.</Txt>
            <ExerciseThumb id={ex.id} size={40} />
            <View style={{ flex: 1 }}>
              <Txt numberOfLines={1} style={out ? { textDecorationLine: 'line-through', opacity: 0.55 } : undefined}>
                {ex.from ? '⇄ ' : ''}
                {ex.name}
              </Txt>
              <Txt muted style={{ fontSize: 13 }}>
                {out ? 'no cap en el temps · ' : ''}
                {sets} × {ex.repMin}–{ex.repMax}
                {ex.kind === 'time' ? ' s' : ''}
                {s.weight != null ? ` · ${String(s.weight).replace('.', ',')} kg` : ''}
                {s.tone === 'up' ? ' ⬆︎' : ''}
              </Txt>
            </View>
            <Txt muted>›</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Botons per a anar a les altres pantalles. */
export function HomeLinks() {
  return (
    <>
      <Row>
        <Button style={{ flex: 1 }} variant="secondary" title="Progrés" onPress={() => router.push('/progres')} />
        <Button style={{ flex: 1 }} variant="secondary" title="Cos" onPress={() => router.push('/cos')} />
        <Button style={{ flex: 1 }} variant="secondary" title="Historial" onPress={() => router.push('/historial')} />
      </Row>
      <Row>
        <Button style={{ flex: 1 }} variant="secondary" title="Pla" onPress={() => router.push('/pla')} />
        <Button style={{ flex: 1 }} variant="secondary" title="Exercicis" onPress={() => router.push('/exercicis')} />
        <Button style={{ flex: 1 }} variant="secondary" title="Ajustos" onPress={() => router.push('/ajustos')} />
      </Row>

      <Row>
        <Button style={{ flex: 1 }} variant="secondary" title="🗺️ El teu camí" onPress={() => router.push('/cami')} />
        <Button style={{ flex: 1 }} variant="secondary" title="📋 Revisió del mes" onPress={() => router.push('/revisio')} />
      </Row>
      <Row>
        <Button style={{ flex: 1 }} variant="secondary" title="🏃 Altra activitat" onPress={() => router.push('/activitats')} />
      </Row>
      <Row>
        <Button style={{ flex: 1 }} variant="secondary" title="🎯 Objectius" onPress={() => router.push('/objectius')} />
        <Button style={{ flex: 1 }} variant="secondary" title="🧘 Mobilitat" onPress={() => router.push('/mobilitat')} />
      </Row>
    </>
  );
}

/** Sessió exprés de 20–25 min (fora de la rotació). */
export function ExpressBox({ names, time, next, onStart }: { names: string[]; time: number; next: string; onStart: () => void }) {
  const c = useColors();
  return (
    <View style={{ gap: 4, padding: Spacing.sm, borderRadius: 12, backgroundColor: c.input }}>
      <Txt style={{ fontWeight: '700' }}>⚡ Sessió exprés (uns {fmtMinutes(time)})</Txt>
      <Txt muted style={{ fontSize: 13 }}>
        {`Cos sencer en circuit: 2 sèries de cada, per parelles i amb descansos curts, amb el material d’on estàs.\n${names.map((n) => `• ${n}`).join('\n')}\nNo mou el calendari: el pròxim dia continuarà tocant el ${next}.`}
      </Txt>
      <Button small variant="secondary" title="⚡ Començar l’exprés" onPress={onStart} />
    </View>
  );
}

/**
 * Quan es va publicar la versió que tens i, si n'hi ha una de més nova al servidor, un botó per a posar-la
 * (sense tocar les dades: esborra els fitxers de l'app i la torna a carregar).
 */
export function BuildStamp() {
  const g = globalThis as { __gymBuilt?: number; __gymVersion?: string; __gymRepair?: () => void; location?: Location };
  const [check, setCheck] = useState<'?' | 'ok' | 'new'>('?');
  const newer = check === 'new';
  useEffect(() => {
    if (!g.__gymVersion || typeof fetch === 'undefined') return;
    const base = g.location?.pathname.startsWith('/gym') ? '/gym/' : '/';
    fetch(`${base}sw.js`, { cache: 'no-store' })
      .then((r) => r.text())
      .then((t) => {
        const v = t.match(/VERSION = "([^"]+)"/)?.[1];
        if (v) setCheck(v !== g.__gymVersion ? 'new' : 'ok');
      })
      .catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!g.__gymBuilt) return null;
  const d = new Date(g.__gymBuilt);
  const two = (n: number) => String(n).padStart(2, '0');
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      {newer && <Button small title="Hi ha una versió nova · Actualitzar" onPress={() => g.__gymRepair?.()} />}
      <Txt muted style={{ textAlign: 'center', fontSize: 11, opacity: 0.7 }}>
        {`Versió publicada el ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} a les ${two(d.getHours())}:${two(d.getMinutes())}${check === 'ok' ? ' · és l’última' : ''}`}
      </Txt>
    </View>
  );
}

/** Gimnàs i casa un al costat de l'altre (sempre en una fila), amb el temps previst davall del nom. */
export function PlacePicker({
  places,
  value,
  onPick,
  timeOf,
}: {
  places: { id: string; name: string; emoji: string }[];
  value: string | null | undefined;
  onPick: (id: string) => void;
  timeOf: (id: string) => string;
}) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {places.map((pl) => {
        const on = value === pl.id;
        const time = timeOf(pl.id);
        return (
          <Pressable
            key={pl.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${pl.name}${time ? `, ${time}` : ''}`}
            onPress={() => onPick(pl.id)}
            style={{
              flex: 1,
              minWidth: 0,
              alignItems: 'center',
              borderWidth: 1.5,
              borderRadius: 14,
              paddingVertical: 6,
              paddingHorizontal: 6,
              borderColor: on ? c.accent : c.border,
              backgroundColor: on ? c.accent + '22' : 'transparent',
            }}>
            <Text numberOfLines={1} style={{ color: on ? c.accent : c.textSecondary, fontWeight: '700', fontSize: 13 }}>
              {on ? '✓ ' : ''}
              {pl.emoji} {pl.name}
            </Text>
            {!!time && <Text style={{ color: on ? c.accent : c.textSecondary, fontSize: 12, fontWeight: '600' }}>{time}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}
