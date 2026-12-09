import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Button, Card, H2, Label, Notice, Row, Screen, Toggle, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import {
  activeElapsed,
  activityKcal,
  activityTotals,
  activityType,
  allActivityTypes,
  CUSTOM_EMOJIS,
  EFFORT_LABEL,
  paceText,
  type Activity,
  type ActivityType,
  type Effort,
} from '@/data/activities';
import { useStore } from '@/data/store';
import { confirm } from '@/logic/confirm';
import { formatDate, localDateKey } from '@/logic/dates';
import { fmtNum, parseNum } from '@/logic/format';
import { mondayKey } from '@/logic/stats';

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const shiftDay = (key: string, n: number) => {
  const [y, m, d] = key.split('-').map(Number);
  return localDateKey(new Date(y, m - 1, d + n));
};
const fmtTimer = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};
const fmtMin = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min` : `${min} min`);

/** Altres activitats (córrer, bici, el·líptica...): cronòmetre o registre a mà, i resum. */
export default function Activitats() {
  const c = useColors();
  const { state, saveActivity, deleteActivity, saveActivityType, deleteActivityType, setActiveActivity } = useStore();
  const { tipus } = useLocalSearchParams<{ tipus?: string }>();
  const types = allActivityTypes(state.activityTypes);
  const todayKey = localDateKey(new Date());
  const weight = [...state.body].reverse().find((b) => b.weight != null)?.weight ?? null;

  const [typeId, setTypeId] = useState(tipus && types.some((t) => t.id === tipus) ? tipus : types[0].id);
  const [date, setDate] = useState(todayKey);
  const [minutes, setMinutes] = useState('');
  const [km, setKm] = useState('');
  const [effort, setEffort] = useState<Effort>('moderat');
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const active = state.activeActivity;
  const running = active && !active.endedAt ? active : null;
  const ended = active?.endedAt ? active : null;
  const paused = !!running?.pausedAt;
  // Dades per a guardar l'activitat acabada (temps comptat, km i esforç)
  const [finMinEdit, setFinMin] = useState<string | null>(null);
  const [finKm, setFinKm] = useState('');
  const [finEffort, setFinEffort] = useState<Effort>('moderat');
  // Minuts comptats pel cronòmetre, si no els has canviat a mà
  const finMin = finMinEdit ?? (ended ? String(Math.max(1, Math.round(activeElapsed(ended, ended.endedAt!) / 60000))) : '');
  useEffect(() => {
    if (!running || paused) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running, paused]);

  const type = activityType(state.activityTypes, typeId);
  const mins = parseNum(minutes);
  const dist = parseNum(km);
  const canSave = mins != null && mins > 0;

  const save = () => {
    if (!canSave) return;
    const a: Activity = {
      id: newId(),
      date,
      typeId,
      minutes: Math.round(mins!),
      km: type.distance && dist && dist > 0 ? dist : undefined,
      effort,
      notes: notes.trim() || undefined,
    };
    saveActivity(a);
    const kcal = activityKcal(a, type, weight);
    setSaved(`Guardat: ${type.emoji} ${type.name}, ${fmtMin(a.minutes)}${a.km ? `, ${fmtNum(a.km)} km` : ''}${kcal ? ` (≈ ${kcal} kcal)` : ''}.`);
    setMinutes('');
    setKm('');
    setNotes('');
  };

  const startTimer = () => {
    setActiveActivity({ typeId, startedAt: Date.now() });
    setSaved(null);
  };
  const togglePause = () => {
    if (!running) return;
    const t = Date.now();
    setActiveActivity(
      running.pausedAt
        ? { ...running, pausedAt: null, pausedMs: (running.pausedMs ?? 0) + (t - running.pausedAt) }
        : { ...running, pausedAt: t },
    );
  };
  const stopTimer = () => {
    if (!running) return;
    setFinKm('');
    setFinMin(null);
    setFinEffort('moderat');
    setActiveActivity({ ...running, endedAt: running.pausedAt ?? Date.now() });
  };
  const saveEnded = () => {
    if (!ended) return;
    const m = parseNum(finMin);
    if (m == null || m <= 0) return;
    const t = activityType(state.activityTypes, ended.typeId);
    const d = parseNum(finKm);
    const a: Activity = {
      id: newId(),
      date: localDateKey(new Date(ended.startedAt)),
      typeId: ended.typeId,
      minutes: Math.round(m),
      km: t.distance && d && d > 0 ? d : undefined,
      effort: finEffort,
    };
    saveActivity(a);
    setActiveActivity(null);
    const kcal = activityKcal(a, t, weight);
    setSaved(`Guardat: ${t.emoji} ${t.name}, ${fmtMin(a.minutes)}${a.km ? `, ${fmtNum(a.km)} km` : ''}${kcal ? ` (≈ ${kcal} kcal)` : ''}.`);
  };

  // Resum d'esta setmana i d'este mes
  const weekStart = mondayKey(new Date());
  const monthStart = todayKey.slice(0, 8) + '01';
  const inWeek = state.activities.filter((a) => a.date >= weekStart);
  const inMonth = state.activities.filter((a) => a.date >= monthStart);
  const byType = (list: Activity[]) =>
    types
      .map((t) => ({ t, ...activityTotals(list.filter((a) => a.typeId === t.id)) }))
      .filter((x) => x.count > 0);
  const recent = [...state.activities].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 30);

  const input = { color: c.text, backgroundColor: c.input, borderRadius: 10, padding: 12, fontSize: 16 } as const;

  return (
    <Screen>
      {running && (
        <Card style={{ borderColor: c.accent, borderWidth: 2 }}>
          <Label>En marxa</Label>
          <H2>
            {activityType(state.activityTypes, running.typeId).emoji} {activityType(state.activityTypes, running.typeId).name}
          </H2>
          <Text accessibilityRole="timer" style={{ color: c.text, fontSize: 44, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
            {fmtTimer(activeElapsed(running, now))}
          </Text>
          <Txt muted style={{ fontSize: 13 }}>{paused ? 'En pausa.' : 'Pots tancar l’app: el cronòmetre continua.'}</Txt>
          <Row>
            <Button style={{ flex: 1 }} variant="secondary" title={paused ? '▶ Reprendre' : '❚❚ Pausa'} onPress={togglePause} />
            <Button style={{ flex: 1 }} title="■ Acabar" onPress={stopTimer} />
            <Button
              variant="ghost"
              title="Cancel·lar"
              onPress={() => confirm('Cancel·lar', 'Es perdrà el temps del cronòmetre.', 'Cancel·lar', () => setActiveActivity(null))}
            />
          </Row>
        </Card>
      )}

      {ended && (() => {
        const t = activityType(state.activityTypes, ended.typeId);
        const m = parseNum(finMin);
        const d = parseNum(finKm);
        const extra = m && m > 0
          ? [paceText({ id: '', date: todayKey, typeId: t.id, minutes: m, km: d ?? undefined }, t), (() => {
              const k = activityKcal({ id: '', date: todayKey, typeId: t.id, minutes: m, effort: finEffort }, t, weight);
              return k ? `≈ ${k} kcal` : null;
            })()].filter(Boolean).join(' · ')
          : '';
        return (
          <Card style={{ borderColor: c.success, borderWidth: 2 }}>
            <Label>Acabada</Label>
            <H2>
              {t.emoji} {t.name}
            </H2>
            <Row>
              <View style={{ flex: 1, gap: 4 }}>
                <Txt muted style={{ fontSize: 13 }}>Minuts (pots canviar-los)</Txt>
                <TextInput accessibilityLabel="Minuts de l’activitat acabada" value={finMin} onChangeText={setFinMin} keyboardType="numeric" style={input} />
              </View>
              {t.distance && (
                <View style={{ flex: 1, gap: 4 }}>
                  <Txt muted style={{ fontSize: 13 }}>Distància (km)</Txt>
                  <TextInput
                    autoFocus
                    accessibilityLabel="Km de l’activitat acabada"
                    value={finKm}
                    onChangeText={setFinKm}
                    keyboardType="decimal-pad"
                    inputMode="decimal"
                    placeholder={(() => {
                      const last = [...state.activities].reverse().find((a) => a.typeId === t.id && a.km);
                      return last?.km ? fmtNum(last.km) : '—';
                    })()}
                    placeholderTextColor={c.textSecondary}
                    style={input}
                  />
                </View>
              )}
            </Row>
            <Row style={{ gap: 6 }}>
              {(Object.keys(EFFORT_LABEL) as Effort[]).map((e) => (
                <Toggle key={e} label={EFFORT_LABEL[e]} value={finEffort === e} onChange={() => setFinEffort(e)} />
              ))}
            </Row>
            {extra ? <Txt muted style={{ fontSize: 13 }}>{extra}</Txt> : null}
            <Button title="Guardar" disabled={!(m && m > 0)} onPress={saveEnded} />
            <Row>
              <Button small variant="ghost" title="↩ Continuar el cronòmetre" onPress={() => setActiveActivity({ ...ended, endedAt: null, pausedAt: ended.endedAt, pausedMs: ended.pausedMs })} />
              <Button small variant="ghost" title="Descartar" onPress={() => confirm('Descartar', 'No es guardarà esta activitat.', 'Descartar', () => setActiveActivity(null))} />
            </Row>
          </Card>
        );
      })()}
      {saved && !creating && <Notice tone="up">{saved}</Notice>}

      <Card>
        <H2>Què has fet?</H2>
        <Row style={{ flexWrap: 'wrap', gap: 6 }}>
          {types.map((t) => (
            <Toggle key={t.id} label={`${t.emoji} ${t.name}`} value={typeId === t.id} onChange={() => setTypeId(t.id)} />
          ))}
          <Toggle label="＋ Una altra" value={creating} onChange={setCreating} />
        </Row>

        {creating ? (
          <NewType
            onCancel={() => setCreating(false)}
            onSave={(t) => {
              saveActivityType(t);
              setTypeId(t.id);
              setCreating(false);
            }}
          />
        ) : (
          <>
            {!active && <Button variant="secondary" title={`▶ Començar ara amb cronòmetre (${type.name})`} onPress={startTimer} />}
            <Label>O apunta-la a mà</Label>
            <Row style={{ justifyContent: 'space-between' }}>
              <Button small variant="secondary" title="‹" onPress={() => setDate((d) => shiftDay(d, -1))} />
              <Txt style={{ fontWeight: '700' }}>{date === todayKey ? 'Hui' : formatDate(date + 'T12:00:00')}</Txt>
              <Button small variant="secondary" title="›" disabled={date >= todayKey} onPress={() => setDate((d) => shiftDay(d, 1))} />
            </Row>
            <Row>
              <View style={{ flex: 1, gap: 4 }}>
                <Txt muted style={{ fontSize: 13 }}>Minuts</Txt>
                <TextInput accessibilityLabel="Minuts" value={minutes} onChangeText={setMinutes} keyboardType="numeric" placeholder="30" placeholderTextColor={c.textSecondary} style={input} />
              </View>
              {type.distance && (
                <View style={{ flex: 1, gap: 4 }}>
                  <Txt muted style={{ fontSize: 13 }}>Distància (km)</Txt>
                  <TextInput accessibilityLabel="Distància en km" value={km} onChangeText={setKm} keyboardType="decimal-pad" placeholder="5" placeholderTextColor={c.textSecondary} style={input} />
                </View>
              )}
            </Row>
            <Txt muted style={{ fontSize: 13 }}>Esforç</Txt>
            <Row style={{ gap: 6 }}>
              {(Object.keys(EFFORT_LABEL) as Effort[]).map((e) => (
                <Toggle key={e} label={EFFORT_LABEL[e]} value={effort === e} onChange={() => setEffort(e)} />
              ))}
            </Row>
            <TextInput
              accessibilityLabel="Notes"
              value={notes}
              onChangeText={setNotes}
              placeholder="Notes (ruta, com t’has trobat…)"
              placeholderTextColor={c.textSecondary}
              style={input}
            />
            {canSave && (
              <Txt muted style={{ fontSize: 13 }}>
                {[
                  paceText({ id: '', date, typeId, minutes: mins!, km: dist ?? undefined }, type),
                  (() => {
                    const k = activityKcal({ id: '', date, typeId, minutes: mins!, effort }, type, weight);
                    return k ? `≈ ${k} kcal` : null;
                  })(),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Txt>
            )}
            <Button title="Guardar l’activitat" disabled={!canSave} onPress={save} />
            {!weight && <Txt muted style={{ fontSize: 12 }}>Apunta el teu pes en «Cos» per a veure les calories aproximades.</Txt>}
          </>
        )}
      </Card>

      {(inWeek.length > 0 || inMonth.length > 0) && (
        <Card>
          <H2>Resum</H2>
          {[
            ['Esta setmana', inWeek],
            ['Este mes', inMonth],
          ].map(([label, list]) => {
            const l = list as Activity[];
            if (!l.length) return null;
            const tot = activityTotals(l);
            return (
              <View key={label as string} style={{ gap: 2 }}>
                <Label>{label as string}</Label>
                <Txt>
                  {tot.count} {tot.count === 1 ? 'activitat' : 'activitats'} · {fmtMin(tot.minutes)}
                  {tot.km > 0 ? ` · ${fmtNum(Math.round(tot.km * 10) / 10)} km` : ''}
                </Txt>
                {byType(l).map((x) => (
                  <Txt key={x.t.id} muted style={{ fontSize: 13 }}>
                    {x.t.emoji} {x.t.name}: {x.count}× · {fmtMin(x.minutes)}
                    {x.km > 0 ? ` · ${fmtNum(Math.round(x.km * 10) / 10)} km` : ''}
                  </Txt>
                ))}
              </View>
            );
          })}
        </Card>
      )}

      {recent.length > 0 && (
        <Card>
          <H2>Últimes activitats</H2>
          {recent.map((a) => {
            const t = activityType(state.activityTypes, a.typeId);
            const extra = [a.km ? `${fmtNum(a.km)} km` : null, paceText(a, t), a.effort ? EFFORT_LABEL[a.effort].toLowerCase() : null]
              .filter(Boolean)
              .join(' · ');
            return (
              <Row key={a.id} style={{ borderTopWidth: 1, borderColor: c.border, paddingTop: 6, alignItems: 'flex-start' }}>
                <Txt style={{ fontSize: 22 }}>{t.emoji}</Txt>
                <View style={{ flex: 1 }}>
                  <Txt>
                    {t.name} · {fmtMin(a.minutes)}
                  </Txt>
                  <Txt muted style={{ fontSize: 12 }}>
                    {formatDate(a.date + 'T12:00:00')}
                    {extra ? ` · ${extra}` : ''}
                  </Txt>
                  {a.notes && <Txt muted style={{ fontSize: 12 }}>{a.notes}</Txt>}
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Esborrar ${t.name} del ${a.date}`}
                  hitSlop={8}
                  onPress={() => confirm('Esborrar', `S’esborrarà ${t.name} (${fmtMin(a.minutes)}).`, 'Esborrar', () => deleteActivity(a.id))}>
                  <Txt muted>✕</Txt>
                </Pressable>
              </Row>
            );
          })}
        </Card>
      )}

      {state.activityTypes.length > 0 && (
        <Card>
          <Label>Les teues activitats</Label>
          {state.activityTypes.map((t) => {
            const used = state.activities.some((a) => a.typeId === t.id);
            return (
              <Row key={t.id} style={{ justifyContent: 'space-between' }}>
                <Txt>
                  {t.emoji} {t.name}
                </Txt>
                {used ? (
                  <Txt muted style={{ fontSize: 12 }}>en ús</Txt>
                ) : (
                  <Button small variant="ghost" title="Esborrar" onPress={() => deleteActivityType(t.id)} />
                )}
              </Row>
            );
          })}
        </Card>
      )}

      <Button variant="ghost" title="Tornar a l’inici" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
    </Screen>
  );
}

function NewType({ onSave, onCancel }: { onSave: (t: ActivityType) => void; onCancel: () => void }) {
  const c = useColors();
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState(CUSTOM_EMOJIS[0]);
  const [distance, setDistance] = useState(false);
  const [met, setMet] = useState(6);
  return (
    <View style={{ gap: 8 }}>
      <Label>Activitat nova</Label>
      <TextInput
        accessibilityLabel="Nom de l’activitat"
        value={name}
        onChangeText={setName}
        placeholder="P. ex. Natació, pàdel, ioga…"
        placeholderTextColor={c.textSecondary}
        style={{ color: c.text, backgroundColor: c.input, borderRadius: 10, padding: 12, fontSize: 16 }}
      />
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>
        {CUSTOM_EMOJIS.map((e) => (
          <Toggle key={e} label={e} value={emoji === e} onChange={() => setEmoji(e)} />
        ))}
      </Row>
      <Toggle label="Apuntar la distància (km)" value={distance} onChange={setDistance} />
      <Txt muted style={{ fontSize: 13 }}>Com d’intensa sol ser?</Txt>
      <Row style={{ gap: 6, flexWrap: 'wrap' }}>
        {(
          [
            [3.5, 'Suau (ioga, passeig)'],
            [6, 'Mitjana (natació, pàdel)'],
            [8.5, 'Forta (futbol, boxa)'],
          ] as const
        ).map(([v, l]) => (
          <Toggle key={v} label={l} value={met === v} onChange={() => setMet(v)} />
        ))}
      </Row>
      <Row>
        <Button
          style={{ flex: 1 }}
          title="Crear"
          disabled={!name.trim()}
          onPress={() => onSave({ id: `act-${Date.now().toString(36)}`, name: name.trim(), emoji, distance, met })}
        />
        <Button style={{ flex: 1 }} variant="secondary" title="Cancel·lar" onPress={onCancel} />
      </Row>
    </View>
  );
}
