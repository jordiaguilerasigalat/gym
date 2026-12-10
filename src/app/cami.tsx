// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Button, Card, H2, Label, Notice, Row, Screen, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { getDays } from '@/data/plan';
import { useStore } from '@/data/store';
import { BLOCK_META, blockKind, blockLength } from '@/logic/blocks';
import { effectiveBlockWeek, localDateKey } from '@/logic/dates';
import { parseNum } from '@/logic/format';
import { addDays } from '@/logic/body';
import { mondayKey } from '@/logic/stats';
import { bestE1rm, lastLogs, workSets } from '@/logic/progression';
import { healthyRange, milestones, roadmap } from '@/logic/roadmap';

const MONTHS = ['gen.', 'febr.', 'març', 'abr.', 'maig', 'juny', 'jul.', 'ag.', 'set.', 'oct.', 'nov.', 'des.'];
const fmtD = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
const kg = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

/** El teu camí: evolució prevista si segueixes el pla, ajustada a com estàs complint. */
export default function Cami() {
  const c = useColors();
  const { state, updateSettings, saveBody } = useStore();
  const [now] = useState(() => new Date());
  const todayKey = localDateKey(now);
  const goal = Math.max(1, state.settings.trainingWeekdays.length);
  const bw = state.startDate
    ? effectiveBlockWeek(state.startDate, todayKey, state.workouts.map((w) => w.finishedAt), goal)
    : { week: 1, lost: 0 };
  const elapsed = bw.week - 1 + bw.lost;
  const counted = elapsed > 0 ? (bw.week - 1) / elapsed : 1;

  // Compliment de les últimes setmanes acabades (fins a 4; la setmana en curs no compta, encara no ha acabat)
  const thisMonday = mondayKey(now);
  const fullWeeks: string[] = [];
  if (state.startDate) {
    const first = mondayKey(new Date(`${state.startDate}T12:00:00`));
    for (let k = addDays(thisMonday, -7); k >= first && fullWeeks.length < 4; k = addDays(k, -7)) fullWeeks.push(k);
  }
  const goalOf = (k: string) => state.weekGoals?.[k] ?? goal;
  const inWeek = (k: string) => state.workouts.filter((w) => { const d = localDateKey(new Date(w.finishedAt)); return d >= k && d < addDays(k, 7); }).length;
  // Les sessions de més (extra) no compensen les que falten d'altres setmanes
  const recent = fullWeeks.reduce((n, k) => n + Math.min(inWeek(k), goalOf(k)), 0);
  const expected = fullWeeks.reduce((n, k) => n + goalOf(k), 0);
  const weeksObserved = fullWeeks.length;
  // Sense cap setmana acabada encara, es preveu com si les fas totes
  const adherence = expected > 0 ? Math.min(1, recent / expected) : 1;

  const lastWeight = [...state.body].reverse().find((b) => b.weight != null)?.weight ?? null;
  const [weightText, setWeightText] = useState('');
  const [heightText, setHeightText] = useState(state.settings.heightCm ? String(state.settings.heightCm) : '');
  const weight = lastWeight;
  const height = state.settings.heightCm;

  const road = roadmap(state.block, bw.week, now, counted);
  const future = road.filter((b) => !b.done).slice(0, 8);
  const ms = milestones(weight, height, adherence);
  const range = height ? healthyRange(height) : null;
  const bmi = weight && height ? weight / (height / 100) ** 2 : null;

  // Força actual dels exercicis principals (millor 1RM estimat de les 3 últimes sessions)
  const mains = getDays()
    .flatMap((d) => d.exercises)
    .filter((e, i, arr) => !e.accessory && e.kind === 'reps' && arr.findIndex((x) => x.id === e.id) === i)
    .map((e) => {
      const h = lastLogs(state.workouts, e.id).slice(0, 3);
      const best = Math.max(0, ...h.map((x) => bestE1rm(workSets(x.log.sets))));
      return { ex: e, now: best };
    })
    .filter((x) => x.now > 0)
    .slice(0, 6);

  const input = { color: c.text, backgroundColor: c.input, borderRadius: 10, padding: 10, fontSize: 16, minWidth: 90 } as const;
  const kind = blockKind(state.block);

  return (
    <Screen>
      <Card>
        <H2>On estàs</H2>
        <Txt>
          Bloc {state.block} ({BLOCK_META[kind].title.toLowerCase()}) · setmana {Math.min(bw.week, blockLength(state.block))} de{' '}
          {blockLength(state.block)}
        </Txt>
        <Txt muted style={{ fontSize: 13 }}>
          {weeksObserved ? `${weeksObserved === 1 ? 'L’última setmana' : `Les últimes ${weeksObserved} setmanes`}: ${recent} de ${expected} sessions (${Math.round(adherence * 100)} %).` : 'Encara no has acabat cap setmana.'}
        </Txt>
        {adherence < 0.7 && state.workouts.length > 0 && (
          <Notice tone="keep">
            Estàs fent menys sessions de les previstes. El pla s’adapta: les setmanes amb poques sessions no fan avançar el bloc, i les dates i
            previsions de davall ja ho tenen en compte. Si et passa sovint, prova el pla de menys dies (Ajustos).
          </Notice>
        )}
      </Card>

      <Card>
        <H2>Les teues dades</H2>
        <Row style={{ flexWrap: 'wrap' }}>
          <View style={{ gap: 4 }}>
            <Txt muted style={{ fontSize: 13 }}>Altura (cm)</Txt>
            <TextInput
              accessibilityLabel="Altura en cm"
              value={heightText}
              onChangeText={(t) => {
                setHeightText(t);
                const n = parseNum(t);
                if (n && n > 120 && n < 230) updateSettings({ heightCm: Math.round(n) });
              }}
              keyboardType="numeric"
              placeholder="181"
              placeholderTextColor={c.textSecondary}
              style={input}
            />
          </View>
          <View style={{ gap: 4 }}>
            <Txt muted style={{ fontSize: 13 }}>Pes (kg)</Txt>
            {lastWeight ? (
              <Txt style={{ fontSize: 18, fontWeight: '700', paddingVertical: 8 }}>{kg(lastWeight)}</Txt>
            ) : (
              <Row>
                <TextInput
                  accessibilityLabel="Pes en kg"
                  value={weightText}
                  onChangeText={setWeightText}
                  keyboardType="decimal-pad"
                  placeholder="86"
                  placeholderTextColor={c.textSecondary}
                  style={input}
                />
                <Button
                  small
                  title="Guardar"
                  disabled={!parseNum(weightText)}
                  onPress={() => saveBody(todayKey, { weight: parseNum(weightText)! })}
                />
              </Row>
            )}
          </View>
        </Row>
        {bmi && range && (
          <Txt muted style={{ fontSize: 13 }}>
            IMC {kg(bmi)}. Per a la teua altura, un pes orientatiu és {range.min}–{range.max} kg, però amb més múscul pots estar bé
            per damunt: mira sobretot la cintura.
          </Txt>
        )}
        {lastWeight && <Txt muted style={{ fontSize: 12 }}>El pes es pren de l’últim que has apuntat en «Cos».</Txt>}
      </Card>

      <Card>
        <H2>Què pots esperar</H2>
        <Txt muted style={{ fontSize: 13 }}>
          {adherence >= 0.85
            ? 'Previsió prudent si fas les sessions del pla, amb la proteïna i les calories recomanades.'
            : `Previsió prudent al ritme actual (${Math.round(adherence * 100)} % de les sessions). Si les fas totes, arribaràs abans.`}{' '}
          L’objectiu és quedar definit amb un pes semblant (recomposició): perds greix i guanyes múscul, així que el pes canvia poc. Si la cintura baixa i la força puja, vas bé encara que la bàscula no es moga.
        </Txt>
        {ms.map((m) => (
          <View key={m.months} style={{ borderTopWidth: 1, borderColor: c.border, paddingTop: 6, gap: 2 }}>
            <Label>{`D’ací a ${m.months} mesos`}</Label>
            <Txt style={{ fontSize: 14 }}>💪 Força: +{Math.round((m.strength - 1) * 100)} % en els exercicis principals</Txt>
            {mains.length > 0 && (
              <Txt muted style={{ fontSize: 12 }}>
                {mains.map((x) => `${x.ex.name.split(' amb ')[0]}: ${kg(x.now)} → ${kg(x.now * m.strength)} kg`).join(' · ')}
              </Txt>
            )}
            {m.weight && (
              <Txt style={{ fontSize: 14 }}>
                ⚖️ Pes: {kg(m.weight.min)}–{kg(m.weight.max)} kg
              </Txt>
            )}
            {m.waistCm && (
              <Txt style={{ fontSize: 14 }}>
                📏 Cintura: {m.waistCm.min === m.waistCm.max ? `−${m.waistCm.max}` : `−${m.waistCm.min} a −${m.waistCm.max}`} cm
              </Txt>
            )}
          </View>
        ))}
        {mains.length > 0 && (
          <Txt muted style={{ fontSize: 12 }}>Força = 1RM estimat (el pes que podries alçar una vegada), calculat amb les teues sèries.</Txt>
        )}
        {!height && <Txt muted style={{ fontSize: 12 }}>Posa la teua altura per a afinar la previsió del pes.</Txt>}
      </Card>

      <Card>
        <H2>Els pròxims blocs</H2>
        {future.map((b) => (
          <View
            key={b.block}
            style={{
              borderLeftWidth: 3,
              borderColor: b.current ? c.accent : c.border,
              paddingLeft: 10,
              gap: 1,
              marginBottom: 4,
            }}>
            <Txt style={{ fontWeight: b.current ? '800' : '700', fontSize: 14 }}>
              Bloc {b.block} · {b.kind === 'inici' ? 'Inici' : b.kind === 'volum' ? 'Volum' : 'Força'}
              {b.current ? ' (ara)' : ''}
            </Txt>
            <Txt muted style={{ fontSize: 12 }}>
              {b.current ? `fins al ${fmtD(b.end)}` : `${fmtD(b.start)} – ${fmtD(b.end)}`} · {b.weeks} setmanes (l’última, de descàrrega)
            </Txt>
            <Txt muted style={{ fontSize: 12 }}>{b.summary}</Txt>
          </View>
        ))}
        <Txt muted style={{ fontSize: 12 }}>
          Les dates es mouen soles: si una setmana entrenes poc, no compta i tot es desplaça.
        </Txt>
      </Card>

      <Card>
        <H2>Si perds sessions</H2>
        {[
          'Perds un dia: no passa res. L’app et proposa el següent de la rotació, sense saltar-ne cap.',
          'Una setmana vas menys dies (o més): tria-ho a l’inici en «Esta setmana vaig» i la setmana es redissenya amb el que ja has fet.',
          'Una setmana amb menys de la meitat de les sessions no compta: el bloc no avança fins que el fas.',
          'Tornes després de 15 dies o més: els pesos proposats baixen un 10 % (un 20 % si en són 29 o més) i en 1–3 sessions recuperes on estaves.',
          'Si fa setmanes que no arribes als dies previstos, l’app et recomana el pla de menys dies.',
        ].map((t) => (
          <Txt key={t} style={{ fontSize: 13 }}>
            • {t}
          </Txt>
        ))}
      </Card>

      <Button variant="secondary" title="Veure el pla d’entrenament" onPress={() => router.push('/pla')} />
    </Screen>
  );
}
