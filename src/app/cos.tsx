import { router } from 'expo-router';
import { confirm } from '@/logic/confirm';
import { PhotoQuick } from '@/components/photo-quick';
import { measureDayOf } from '@/logic/checkin';
import { useState } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';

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
  MENU_ALTS,
  MIN_KCAL,
  TIMING,
  rollingWeight,
  SHOPPING,
  SWAPS,
  waistDue,
  weightStats,
} from '@/logic/body';
import { formatDate, localDateKey } from '@/logic/dates';
import { copyText } from '@/logic/export';
import { fmtNum, parseNum } from '@/logic/format';

const f1 = (n: number) => n.toFixed(1).replace('.', ',');

export default function Cos() {
  const c = useColors();
  const { state, saveBody, setKcalTarget, markReview, updateSettings } = useStore();
  const todayKey = localDateKey(new Date());
  const [date, setDate] = useState(todayKey);
  const entry = state.body.find((b) => b.date === date);
  const str = (n?: number) => (n == null ? '' : fmtNum(n).replace(/\./g, ''));
  const formFor = (e?: typeof entry) => ({
    weight: str(e?.weight),
    waist: str(e?.waist),
    chest: str(e?.chest),
    steps: str(e?.steps),
    sleep: str(e?.sleep),
    protein: str(e?.protein),
  });
  const [form, setForm] = useState(() => formFor(entry));
  const [saved, setSaved] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [showDiet, setShowDiet] = useState(false);
  // En canviar de dia, el formulari es torna a omplir amb les dades d'eixe dia
  const [formDate, setFormDate] = useState(date);
  if (formDate !== date) {
    setFormDate(date);
    setForm(formFor(entry));
    setSaved(false);
  }

  const save = () => {
    const n = (t: string) => parseNum(t.replace(/\.(?=\d{3})/g, '')) ?? undefined;
    saveBody(date, { weight: n(form.weight), waist: n(form.waist), chest: n(form.chest), steps: n(form.steps), sleep: n(form.sleep), protein: n(form.protein) });
    setSaved(true);
  };

  const ws = weightStats(state.body, todayKey);
  const rolling = rollingWeight(state.body).slice(-60);
  const waistDueDay = measureDayOf(state.settings) == null ? waistDue(state, todayKey) : null;
  const steps7 = avgBetween(state.body, 'steps', addDays(todayKey, -6), todayKey);
  const sleep7 = avgBetween(state.body, 'sleep', addDays(todayKey, -6), todayKey);
  const protein7 = avgBetween(state.body, 'protein', addDays(todayKey, -6), todayKey);
  const proteinTarget = state.settings.proteinTarget;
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
          <Field label="Pit (cm)" value={form.chest} onChange={(t) => setForm({ ...form, chest: t })} />
          <View style={{ flex: 1 }} />
        </Row>
        <PhotoQuick date={date} />
        <Txt muted style={{ fontSize: 12 }}>
          Cintura a l’altura del melic i pit a l’altura dels mugrons, amb els braços relaxats i sense inflar el pit. Fotos amb la mateixa llum i
          postura cada vegada.
        </Txt>
        <Label>Opcional</Label>
        <Row>
          <Field label="Passos" value={form.steps} onChange={(t) => setForm({ ...form, steps: t })} />
          <Field label="Son (hores)" value={form.sleep} onChange={(t) => setForm({ ...form, sleep: t })} />
        </Row>
        <Row>
          <Field label={`Proteïna (g · objectiu ${state.settings.proteinTarget})`} value={form.protein} onChange={(t) => setForm({ ...form, protein: t })} />
          <View style={{ flex: 1, justifyContent: 'flex-end' }}>
            <Button
              small
              variant="secondary"
              title="✓ He arribat"
              onPress={() => setForm({ ...form, protein: String(state.settings.proteinTarget) })}
            />
          </View>
        </Row>
        <Button title={saved ? 'Guardat ✓' : 'Guardar'} onPress={save} />
        {entry && (
          <Button
            small
            variant="ghost"
            title="🗑️ Esborrar les dades d’este dia"
            onPress={() =>
              confirm('Esborrar', `S’esborraran el pes, les mesures i els hàbits apuntats ${date === todayKey ? 'hui' : 'eixe dia'}.`, 'Esborrar', () => {
                saveBody(date, { weight: undefined, waist: undefined, chest: undefined, steps: undefined, sleep: undefined, protein: undefined });
                setForm(formFor(undefined));
              })
            }
          />
        )}
        <Txt muted style={{ fontSize: 12 }}>Només cal el dia de les mesures (pes en dejú, cintura i pit; la foto, si vols). Tota la resta és opcional: si et peses algun matí més, la mitjana serà més fiable.</Txt>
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

      <TapeHistory title="Cintura" field="waist" empty="Mesura-la cada setmana (el dia de les mesures)." goodDown />
      <TapeHistory title="Pit" field="chest" empty="Mesura’l cada setmana, el mateix dia que la cintura." />
      <ChestWaist />

      <Measures />

      <Button variant="secondary" title="📷 Fotos de progrés" onPress={() => router.push('/fotos')} />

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
        {protein7.value != null && (
          <Habit
            label="Proteïna"
            value={protein7.value != null ? `${Math.round(protein7.value)} g` : '—'}
            goal={`${proteinTarget} g`}
            ok={protein7.value != null ? protein7.value >= proteinTarget * 0.9 : null}
          />
        )}
      </Card>

      <Card>
        <H2>🍽️ Menjar (opcional)</H2>
        <Txt muted style={{ fontSize: 14 }}>
          Sense comptar res: proteïna en cada menjar (carn, peix, ous, iogurt o llegums), verdura al dinar i al sopar, i poc de picar. Amb això i l’entrenament ja vas bé.
        </Txt>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: showDiet }} onPress={() => setShowDiet((v) => !v)}>
          <Txt style={{ color: c.accent, fontWeight: '600' }}>{showDiet ? '▾ Amagar' : '▸ Calories, menú i llista de la compra'}</Txt>
        </Pressable>
        {showDiet && (
          <View style={{ gap: 12 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Button small variant="secondary" title="−50" disabled={kcal - 50 < MIN_KCAL} onPress={() => setKcalTarget(kcal - 50)} />
              <View style={{ alignItems: 'center' }}>
                <Txt style={{ fontSize: 26, lineHeight: 32, fontWeight: '800' }}>{fmtNum(kcal)} kcal</Txt>
                <Txt muted style={{ fontSize: 12 }}>objectiu diari (rang 2.300–2.550)</Txt>
              </View>
              <Button small variant="secondary" title="+50" onPress={() => setKcalTarget(kcal + 50)} />
            </Row>
            <Row style={{ justifyContent: 'space-between' }}>
              <Button
                small
                variant="secondary"
                title="−10"
                onPress={() => updateSettings({ proteinTarget: Math.max(80, proteinTarget - 10) })}
              />
              <Txt>
                Objectiu de proteïna: <Txt style={{ fontWeight: '800' }}>{proteinTarget} g/dia</Txt>
              </Txt>
              <Button small variant="secondary" title="+10" onPress={() => updateSettings({ proteinTarget: proteinTarget + 10 })} />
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
                <Txt style={{ fontWeight: '800' }}>Menjars i entrenament</Txt>
                {TIMING.map((t) => (
                  <Txt key={t} muted style={{ fontSize: 13 }}>• {t}</Txt>
                ))}
                {MENU.map((m) => (
                  <Txt key={m.meal} style={{ fontSize: 14 }}>
                    <Txt style={{ fontWeight: '700', fontSize: 14 }}>{m.meal}: </Txt>
                    {m.text}
                  </Txt>
                ))}
                {SWAPS.map((s) => (
                  <Txt key={s} muted style={{ fontSize: 13 }}>↔︎ {s}</Txt>
                ))}
                {MENU_ALTS.map((m) => (
                  <View key={m.name} style={{ gap: 4, marginTop: 6 }}>
                    <Txt style={{ fontWeight: '800' }}>{m.name}</Txt>
                    {m.meals.map((x) => (
                      <Txt key={x.meal} style={{ fontSize: 14 }}>
                        <Txt style={{ fontWeight: '700', fontSize: 14 }}>{x.meal}: </Txt>
                        {x.text}
                      </Txt>
                    ))}
                  </View>
                ))}
              </View>
            )}
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showShop }} onPress={() => setShowShop((v) => !v)}>
              <Txt style={{ color: c.accent, fontWeight: '600' }}>{showShop ? '▾' : '▸'} Llista de la compra (setmana del menú base)</Txt>
            </Pressable>
            {showShop && (
              <View style={{ gap: 6 }}>
                {SHOPPING.map((g) => (
                  <View key={g.group} style={{ gap: 2 }}>
                    <Txt style={{ fontWeight: '700' }}>{g.group}</Txt>
                    {g.items.map((i) => (
                      <Txt key={i} muted style={{ fontSize: 14 }}>☐ {i}</Txt>
                    ))}
                  </View>
                ))}
                {Platform.OS === 'web' && (
                  <Button
                    small
                    variant="secondary"
                    title="Copiar la llista"
                    onPress={() => copyText(SHOPPING.map((g) => `${g.group}:\n${g.items.map((i) => `- ${i}`).join('\n')}`).join('\n\n'))}
                  />
                )}
              </View>
            )}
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

/** Historial d'una mesura amb cinta (cm), amb la diferència respecte a l'anterior i des del principi. */
function TapeHistory({ title, field, empty, goodDown }: { title: string; field: 'waist' | 'chest'; empty: string; goodDown?: boolean }) {
  const c = useColors();
  const { state } = useStore();
  const list = state.body.filter((b) => b[field] != null).sort((a, b) => a.date.localeCompare(b.date));
  const total = list.length >= 2 ? list.at(-1)![field]! - list[0][field]! : null;
  const good = total != null && (goodDown ? total < 0 : total > 0);
  return (
    <Card>
      <H2>{title}</H2>
      {list.length === 0 ? (
        <Txt muted>{empty}</Txt>
      ) : (
        list.slice(-6).map((b, i, arr) => {
          const prev = i > 0 ? arr[i - 1][field]! : null;
          return (
            <Row key={b.date} style={{ justifyContent: 'space-between' }}>
              <Txt muted style={{ textTransform: 'capitalize' }}>{formatDate(b.date + 'T12:00:00')}</Txt>
              <Txt style={{ fontWeight: '700' }}>
                {f1(b[field]!)} cm{prev != null ? `  (${b[field]! - prev > 0 ? '+' : ''}${f1(b[field]! - prev)})` : ''}
              </Txt>
            </Row>
          );
        })
      )}
      {total != null && Math.abs(total) >= 0.1 && (
        <Txt style={{ color: good ? c.success : c.warning, fontWeight: '700' }}>
          {`Des del principi: ${total > 0 ? '+' : ''}${f1(total)} cm`}
        </Txt>
      )}
    </Card>
  );
}

/** Diferència pit − cintura (la «V»): com més gran, més es nota el pit i menys la panxa. */
function ChestWaist() {
  const c = useColors();
  const { state } = useStore();
  const list = state.body
    .filter((b) => b.chest != null && b.waist != null)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((b) => ({ date: b.date, diff: b.chest! - b.waist! }));
  const last = list.at(-1);
  const total = list.length >= 2 ? last!.diff - list[0].diff : null;
  const color = (d: number) => (d >= 20 ? c.success : d >= 15 ? c.text : c.warning);
  return (
    <Card>
      <H2>📐 Pit − cintura</H2>
      {!last ? (
        <Txt muted>Apunta el pit i la cintura el mateix dia i ací voràs la diferència.</Txt>
      ) : (
        <>
          <Txt style={{ fontSize: 28, fontWeight: '800', color: color(last.diff) }}>{`${f1(last.diff)} cm`}</Txt>
          <Txt muted style={{ fontSize: 13 }}>
            Objectiu: 20–25 cm. Si puja, vas bé encara que els dos números baixen.
          </Txt>
          {list.length >= 2 &&
            list.slice(-6).map((p, i, arr) => {
              const prev = i > 0 ? arr[i - 1].diff : null;
              return (
                <Row key={p.date} style={{ justifyContent: 'space-between' }}>
                  <Txt muted style={{ textTransform: 'capitalize' }}>{formatDate(p.date + 'T12:00:00')}</Txt>
                  <Txt style={{ fontWeight: '700' }}>
                    {f1(p.diff)} cm{prev != null ? `  (${p.diff - prev > 0 ? '+' : ''}${f1(p.diff - prev)})` : ''}
                  </Txt>
                </Row>
              );
            })}
          {total != null && Math.abs(total) >= 0.1 && (
            <Txt style={{ color: total > 0 ? c.success : c.warning, fontWeight: '700' }}>
              {`Des del principi: ${total > 0 ? '+' : ''}${f1(total)} cm`}
            </Txt>
          )}
        </>
      )}
    </Card>
  );
}

const MEASURES = [
  { key: 'arm', label: 'Braç (relaxat)' },
  { key: 'hip', label: 'Maluc' },
  { key: 'thigh', label: 'Cuixa' },
] as const;

/** Mesures extra (cada 2 setmanes), amb la diferència respecte a l'última vegada. */
function Measures() {
  const { state, saveMeasures } = useStore();
  const today = localDateKey(new Date());
  const current = state.measures.find((m) => m.date === today);
  const prev = [...state.measures].reverse().find((m) => m.date !== today);
  const str = (n?: number) => (n == null ? '' : fmtNum(n));
  const [form, setForm] = useState(() => ({
    arm: str(current?.arm),
    hip: str(current?.hip),
    thigh: str(current?.thigh),
  }));
  const [saved, setSaved] = useState(false);
  const save = () => {
    const n = (t: string) => parseNum(t) ?? undefined;
    saveMeasures(today, { arm: n(form.arm), hip: n(form.hip), thigh: n(form.thigh) });
    setSaved(true);
  };
  return (
    <Card>
      <H2>📏 Altres mesures</H2>
      <Txt muted style={{ fontSize: 13 }}>
        Cada 2 setmanes, amb cinta mètrica i sempre en el mateix punt.{prev ? ` Última vegada: ${formatDate(prev.date + 'T12:00:00')}.` : ''}
      </Txt>
      <Row style={{ flexWrap: 'wrap' }}>
        {MEASURES.map((m) => {
          const before = prev?.[m.key];
          const now = parseNum(form[m.key]);
          const diff = before != null && now != null ? now - before : null;
          return (
            <View key={m.key} style={{ width: '47%' }}>
              <Field
                label={`${m.label} (cm)${diff != null ? ` ${diff > 0 ? '+' : ''}${f1(diff)}` : before != null ? ` · abans ${f1(before)}` : ''}`}
                value={form[m.key]}
                onChange={(t) => {
                  setForm({ ...form, [m.key]: t });
                  setSaved(false);
                }}
              />
            </View>
          );
        })}
      </Row>
      <Button small title={saved ? 'Guardat ✓' : 'Guardar mesures d’hui'} onPress={save} />
    </Card>
  );
}
