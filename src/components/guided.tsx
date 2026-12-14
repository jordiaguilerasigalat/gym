import { useEffect, useState } from 'react';
import { Image, Text, View, type ImageSourcePropType } from 'react-native';

import { Button, Row, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { useStore } from '@/data/store';
import { beep, unlockAudio, vibrate } from '@/logic/alerts';
import { fmtSeconds } from '@/logic/format';

export type Step = { text: string; sec: number; img?: ImageSourcePropType };

const FIGURE_4 = require('../../assets/stretches/figura-4.webp');

export const WARMUP_STEPS: Step[] = [
  { text: 'Bici, cinta o el·líptica suau, a ritme còmode (o caminar per casa)', sec: 180 },
  { text: 'Cercles d’espatles: 10 cap avant i 10 cap arrere', sec: 30 },
  { text: 'Gat-camell a quatre grapes: arredonir i arquejar l’esquena a poc a poc', sec: 30 },
  { text: 'Balancejos de cama dreta (avant i arrere)', sec: 25 },
  { text: 'Balancejos de cama esquerra (avant i arrere)', sec: 25 },
  { text: 'Rotacions de tronc de peu, braços relaxats', sec: 25 },
  { text: 'Esquats sense pes, lents i profunds', sec: 40 },
];

export const COOLDOWN_STEPS: Step[] = [
  { text: 'Quàdriceps cama dreta: de peu, porta el taló al cul', sec: 30 },
  { text: 'Quàdriceps cama esquerra', sec: 30 },
  { text: 'Isquiotibials: cama dreta estirada en un banc, inclina’t amb l’esquena recta', sec: 30 },
  { text: 'Isquiotibials: cama esquerra', sec: 30 },
  {
    text: 'Glutis dret (figura 4): tombat panxa amunt, posa el turmell dret sobre el genoll esquerre (les cames fan un 4) i porta la cuixa esquerra cap al pit. També es pot fer assegut en un banc, inclinant-te avant',
    sec: 30,
    img: FIGURE_4,
  },
  { text: 'Glutis esquerre (figura 4): ara el turmell esquerre sobre el genoll dret', sec: 30, img: FIGURE_4 },
  { text: 'Pit: avantbraç en el marc d’una porta i gira el cos cap a fora (cada costat 15 s)', sec: 30 },
  { text: 'Esquena: agafa’t a una barra o columna i tira el maluc arrere', sec: 30 },
  { text: 'Respiració lenta: 4 s agafant aire, 6 s traient-lo', sec: 60 },
];

/** Dies de descans: uns 10 minuts per a malucs, esquena i espatles (el que més es carrega amb el pla). */
export const MOBILITY_STEPS: Step[] = [
  { text: 'Respiració: 5 respiracions lentes, panxa amunt i genolls doblegats', sec: 45 },
  { text: 'Gat-camell a quatre grapes: arredonir i arquejar l’esquena a poc a poc', sec: 45 },
  { text: 'Fil de l’agulla: a quatre grapes, passa el braç dret per davall del cos i gira', sec: 40 },
  { text: 'Fil de l’agulla: braç esquerre', sec: 40 },
  { text: 'Gambada baixa amb el genoll dret a terra: empeny el maluc avant (flexor del maluc)', sec: 45 },
  { text: 'Gambada baixa: genoll esquerre a terra', sec: 45 },
  { text: '90/90 a terra: gira els genolls d’un costat a l’altre a poc a poc', sec: 60 },
  { text: 'Esquat profund agafat a una porta o columna, talons a terra', sec: 45 },
  { text: 'Pont de glutis lent: puja, aguanta 2 s dalt i baixa', sec: 45 },
  { text: 'Àngels a la paret: esquena a la paret, puja i baixa els braços sense separar-los', sec: 45 },
  { text: 'Estirament de pit a la porta (cada costat la meitat del temps)', sec: 40 },
  { text: 'Isquiotibials tombat: cama estirada amunt amb una tovallola (cada cama la meitat)', sec: 60 },
  { text: 'Postura del xiquet: braços avant i respiració lenta', sec: 60 },
];

/** Rutina per passos amb compte enrere i avís en canviar de pas. */
export function GuidedRoutine({ title, steps }: { title: string; steps: Step[] }) {
  const c = useColors();
  const { state } = useStore();
  const alerts = state.settings.alerts;
  const [run, setRun] = useState<{ i: number; endsAt: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const total = steps.reduce((n, s) => n + s.sec, 0);

  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [run]);

  const left = run ? Math.max(0, Math.ceil((run.endsAt - now) / 1000)) : 0;

  // En acabar un pas, passa al següent (o acaba) i avisa
  useEffect(() => {
    if (!run || left > 0) return;
    if (alerts.sound) beep(run.i + 1 < steps.length ? 1 : 3, 880);
    if (alerts.vibrate) vibrate(run.i + 1 < steps.length ? [200] : [300, 150, 300]);
    const t = setTimeout(() => setRun(run.i + 1 < steps.length ? { i: run.i + 1, endsAt: Date.now() + steps[run.i + 1].sec * 1000 } : null), 0);
    return () => clearTimeout(t);
  }, [left, run, steps, alerts]);

  const go = (i: number) => {
    unlockAudio();
    setNow(Date.now());
    setRun(i >= 0 && i < steps.length ? { i, endsAt: Date.now() + steps[i].sec * 1000 } : null);
  };

  if (!run) {
    return (
      <View style={{ gap: 4 }}>
        {steps.map((s, i) => (
          <View key={s.text} style={{ gap: 4 }}>
            <Txt muted style={{ fontSize: 13 }}>
              • {s.text} ({fmtSeconds(s.sec)})
            </Txt>
            {s.img && s.img !== steps[i - 1]?.img && <StepImage src={s.img} />}
          </View>
        ))}
        <Button small title={`▶ ${title} (${Math.round(total / 60)} min)`} onPress={() => go(0)} />
      </View>
    );
  }
  const step = steps[run.i];
  return (
    <View style={{ gap: 8, backgroundColor: c.input, borderRadius: 12, padding: 12 }}>
      {/* El compte enrere dalt de tot, perquè es veja sense haver de baixar */}
      <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Txt muted style={{ fontSize: 13 }}>
          Pas {run.i + 1} de {steps.length}
        </Txt>
        <Text accessibilityRole="timer" style={{ color: c.accent, fontSize: 40, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
          {fmtSeconds(left)}
        </Text>
      </Row>
      <Txt style={{ fontWeight: '700', fontSize: 16 }}>{step.text}</Txt>
      {step.img && <StepImage src={step.img} />}
      {steps[run.i + 1] && <Txt muted style={{ fontSize: 13 }}>Després: {steps[run.i + 1].text}</Txt>}
      <Row>
        <Button small variant="secondary" title="‹ Anterior" disabled={run.i === 0} onPress={() => go(run.i - 1)} />
        <Button small variant="secondary" title="Següent ›" onPress={() => go(run.i + 1)} />
        <Button small variant="ghost" title="Parar" onPress={() => go(-1)} />
      </Row>
    </View>
  );
}

function StepImage({ src }: { src: ImageSourcePropType }) {
  return (
    <View style={{ width: '100%', maxWidth: 360, aspectRatio: 3 / 2, alignSelf: 'center', borderRadius: 10, overflow: 'hidden' }}>
      <Image source={src} resizeMode="contain" accessibilityLabel="Foto de l’estirament" style={{ width: '100%', height: '100%' }} />
    </View>
  );
}
