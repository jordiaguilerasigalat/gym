import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { LineChart } from '@/components/line-chart';
import { Button, Card, H2, Label, Notice, Row, Screen, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { useStore } from '@/data/store';
import {
  addDays,
  avgBetween,
  blockDay,
  carbsFor,
  currentReview,
  MACROS,
  MENU,
  MIN_KCAL,
  rollingWeight,
  SWAPS,
  waistDue,
  weightStats,
} from '@/logic/body';
import { formatDate, localDateKey } from '@/logic/dates';
import { fmtNum, parseNum } from '@/logic/format';

const f1 = (n: number) => n.toFixed(1).replace('.', ',');

export default function Cos() {
  const c = useColors();
  const { state, saveBody, setKcalTarget, markReview } = useStore();
  const todayKey = localDateKey(new Date());
  const [date, setDate] = useState(todayKey);
  const entry = state.body.find((b) => b.date === date);
  const str = (n?: number) => (n == null ? '' : fmtNum(n).replace(/\./g, ''));
  const formFor = (e?: typeof entry) => ({ weight: str(e?.weight), waist: str(e?.waist), steps: str(e?.steps), sleep: str(e?.sleep) });
  const [form, setForm] = useState(() => formFor(entry));
  const [saved, setSaved] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  // En canviar de dia, el formulari es torna a omplir amb les dades d'eixe dia
  const [formDate, setFormDate] = useState(date);
  if (formDate !== date) {
    setFormDate(date);
    setForm(formFor(entry));
    setSaved(false);
  }

  const save = () => {
    const n = (t: string) => parseNum(t.replace(/\.(?=\d{3})/g, '')) ?? undefined;
    saveBody(date, { weight: n(form.weight), waist: n(form.waist), steps: n(form.steps), sleep: n(form.sleep) });
    setSaved(true);
  };

  const ws = weightStats(state.body, todayKey);
  const rolling = rollingWeight(state.body).slice(-60);
  const waistDueDay = waistDue(state, todayKey);
  const waists = state.body.filter((b) => b.waist != null);
  const steps7 = avgBetween(state.body, 'steps', addDays(todayKey, -6), todayKey);
  const sleep7 = avgBetween(state.body, 'sleep', addDays(todayKey, -6), todayKey);
  const review = currentReview(state, todayKey);
  const day = blockDay(state.startDate, todayKey);
  const kcal = state.kcalTarget;

  return (
    <Screen>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Button small variant="secondary" title="‹" onPress={() => setDate((d) => addDays(d, -1))} />
          <View style={{ alignItems: 'center' }}>
            <Label>Registre</Label>
            <Txt style={{ fontWeight: '700', textTransform: 'capitalize' }}>
              {date === todayKey ? 'Hui' : date === addDays(todayKey, -1) ? 'Ahir' : formatDate(date + 'T12:00:00')}
            </Txt>
          </View>
          <Button small variant="secondary" title="›" disabled={date >= todayKey} onPress={() => setDate((d) => addDays(d, 1))} />
        </Row>
        {waistDueDay != null && date === todayKey && <Notice tone="warn">📏 Toca mesurar la cintura (dia {waistDueDay} del bloc), a l’altura del melic.</Notice>}
        <Row>
          <Field label="Pes (kg, en dejú)" value={form.weight} onChange={(t) => setForm({ ...form, weight: t })} />
          <Field label="Cintura (cm)" value={form.waist} onChange={(t) => setForm({ ...form, waist: t })} />
        </Row>
        <Row>
          <Field label="Passos" value={form.steps} onChange={(t) => setForm({ ...form, steps: t })} />
          <Field label="Son (hores)" value={form.sleep} onChange={(t) => setForm({ ...form, sleep: t })} />
        </Row>
        <Button title={saved ? 'Guardat ✓' : 'Guardar'} onPress={save} />
        <Txt muted style={{ fontSize: 12 }}>Pesa’t 3–4 matins per setmana en dejú. Compta la mitjana, no el pes d’un dia.</Txt>
      </Card>

      <Card>
        <H2>Pes</H2>
        {ws.avg7 == null ? (
          <Txt muted>Encara no hi ha pesos d’esta setmana.</Txt>
        ) : (
          <Row style={{ alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <View style={{ flex: 1 }}>
              <Label>Mitjana 7 dies</Label>
              <Txt style={{ fontSize: 26, lineHeight: 32, fontWeight: '800' }}>{f1(ws.avg7)} kg</Txt>
              <Txt muted style={{ fontSize: 12 }}>{ws.n7} {ws.n7 === 1 ? 'pesada' : 'pesades'}</Txt>
            </View>
            {ws.weeklyChange != null && (
              <View style={{ flex: 1 }}>
                <Label>Ritme</Label>
                <Text
                  style={{
                    fontSize: 22,
                    fontWeight: '800',
                    color: ws.weeklyChange < -0.5 ? c.warning : ws.weeklyChange <= -0.1 ? c.success : c.text,
                  }}>
                  {ws.weeklyChange > 0 ? '+' : ''}
                  {f1(ws.weeklyChange)} kg/setm.
                </Text>
                <Txt muted style={{ fontSize: 12 }}>Objectiu: −0,2 a −0,4</Txt>
              </View>
            )}
          </Row>
        )}
        {rolling.length >= 2 && (
          <LineChart
            points={rolling.map((p) => ({ label: p.date.slice(8, 10) + '/' + Number(p.date.slice(5, 7)), value: p.value }))}
            format={(v) => f1(v)}
            height={170}
          />
        )}
        {rolling.length >= 2 && <Txt muted style={{ fontSize: 12 }}>La línia és la mitjana dels últims 7 dies.</Txt>}
      </Card>

      <Card>
        <H2>Cintura</H2>
        {waists.length === 0 ? (
          <Txt muted>Mesura-la els dies 1, 15 i 29 del bloc.</Txt>
        ) : (
          waists.slice(-6).map((b, i, arr) => {
            const prev = i > 0 ? arr[i - 1].waist! : null;
            return (
              <Row key={b.date} style={{ justifyContent: 'space-between' }}>
                <Txt muted style={{ textTransform: 'capitalize' }}>{formatDate(b.date + 'T12:00:00')}</Txt>
                <Txt style={{ fontWeight: '700' }}>
                  {f1(b.waist!)} cm{prev != null ? `  (${b.waist! - prev > 0 ? '+' : ''}${f1(b.waist! - prev)})` : ''}
                </Txt>
              </Row>
            );
          })
        )}
      </Card>

      <Card>
        <H2>📋 Revisió del dia 15</H2>
        {!review ? (
          <Txt muted>Comença el bloc (el primer entrenament) per a tindre revisió.</Txt>
        ) : 'pending' in review ? (
          <Txt muted>Dia {day} del bloc: falten {review.daysLeft} dies per a la revisió. Pesa’t i mesura la cintura per a tindre dades.</Txt>
        ) : (
          <>
            {review.lines.map((l) => (
              <Txt key={l} style={{ fontSize: 14 }}>• {l}</Txt>
            ))}
            <Notice tone={review.verdict === 'mantin' ? 'up' : review.verdict === 'falten-dades' ? 'keep' : 'warn'}>{review.text}</Notice>
            {review.done ? (
              <Txt muted style={{ fontSize: 13 }}>Revisió del dia {review.day} feta ✓</Txt>
            ) : review.kcalDelta !== 0 ? (
              <Button
                title={`Aplicar: ${review.kcalDelta > 0 ? '+' : ''}${review.kcalDelta} kcal (${Math.max(MIN_KCAL, kcal + review.kcalDelta)} kcal/dia)`}
                onPress={() => {
                  setKcalTarget(Math.max(MIN_KCAL, kcal + review.kcalDelta));
                  markReview(review.key);
                }}
              />
            ) : review.verdict === 'mantin' ? (
              <Button variant="secondary" title="Entesos, mantinc les calories" onPress={() => markReview(review.key)} />
            ) : null}
          </>
        )}
      </Card>

      <Card>
        <H2>Hàbits (mitjana 7 dies)</H2>
        <Habit
          label="Passos"
          value={steps7.value != null ? fmtNum(Math.round(steps7.value)) : '—'}
          goal="7.000–10.000"
          ok={steps7.value != null ? steps7.value >= 7000 : null}
        />
        <Habit
          label="Son"
          value={sleep7.value != null ? `${f1(sleep7.value)} h` : '—'}
          goal="7–8 h"
          ok={sleep7.value != null ? sleep7.value >= 7 : null}
        />
      </Card>

      <Card>
        <H2>Dieta</H2>
        <Row style={{ justifyContent: 'space-between' }}>
          <Button small variant="secondary" title="−50" disabled={kcal - 50 < MIN_KCAL} onPress={() => setKcalTarget(kcal - 50)} />
          <View style={{ alignItems: 'center' }}>
            <Txt style={{ fontSize: 26, lineHeight: 32, fontWeight: '800' }}>{fmtNum(kcal)} kcal</Txt>
            <Txt muted style={{ fontSize: 12 }}>objectiu diari (rang 2.200–2.450)</Txt>
          </View>
          <Button small variant="secondary" title="+50" onPress={() => setKcalTarget(kcal + 50)} />
        </Row>
        <Row style={{ justifyContent: 'space-around' }}>
          <Macro label="Proteïna" value={MACROS.protein} />
          <Macro label="Greixos" value={MACROS.fat} />
          <Macro label="Hidrats" value={`~${carbsFor(kcal)} g`} />
        </Row>
        <Txt muted style={{ fontSize: 12 }}>No baixes de {fmtNum(MIN_KCAL)} kcal de manera sostinguda.</Txt>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: showMenu }} onPress={() => setShowMenu((v) => !v)}>
          <Txt style={{ color: c.accent, fontWeight: '600' }}>{showMenu ? '▾' : '▸'} Menú base i canvis ràpids</Txt>
        </Pressable>
        {showMenu && (
          <View style={{ gap: 6 }}>
            {MENU.map((m) => (
              <Txt key={m.meal} style={{ fontSize: 14 }}>
                <Txt style={{ fontWeight: '700', fontSize: 14 }}>{m.meal}: </Txt>
                {m.text}
              </Txt>
            ))}
            {SWAPS.map((s) => (
              <Txt key={s} muted style={{ fontSize: 13 }}>↔︎ {s}</Txt>
            ))}
          </View>
        )}
      </Card>
    </Screen>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (t: string) => void }) {
  const c = useColors();
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
      <Txt muted style={{ fontSize: 12 }}>{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={(t) => onChange(t.replace(/[^0-9.,]/g, ''))}
        keyboardType="decimal-pad"
        inputMode="decimal"
        placeholder="—"
        placeholderTextColor={c.textSecondary}
        style={{ width: '100%', height: 46, borderRadius: 10, paddingHorizontal: 12, fontSize: 18, fontWeight: '600', color: c.text, backgroundColor: c.input }}
      />
    </View>
  );
}

function Habit({ label, value, goal, ok }: { label: string; value: string; goal: string; ok: boolean | null }) {
  const c = useColors();
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <View>
        <Txt>{label}</Txt>
        <Txt muted style={{ fontSize: 12 }}>Objectiu: {goal}</Txt>
      </View>
      <Text style={{ fontSize: 18, fontWeight: '800', color: ok == null ? c.textSecondary : ok ? c.success : c.warning }}>
        {value} {ok == null ? '' : ok ? '✓' : '↑'}
      </Text>
    </Row>
  );
}

function Macro({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Txt muted style={{ fontSize: 12 }}>{label}</Txt>
      <Txt style={{ fontWeight: '700' }}>{value}</Txt>
    </View>
  );
}
