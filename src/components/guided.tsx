import { useEffect, useState } from 'react';
import { Image, Text, View, type ImageSourcePropType } from 'react-native';

import { Button, Row, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { useStore } from '@/data/store';
import { beep, unlockAudio, vibrate } from '@/logic/alerts';
import { fmtSeconds } from '@/logic/format';
import type { Step, StepImage } from '@/data/routines';

export type { Step } from '@/data/routines';
export { COOLDOWN_STEPS, MOBILITY_STEPS, WARMUP_STEPS } from '@/data/routines';

/** Fotos dels passos (per clau, perquè les dades no depenguen de les imatges). */
const STEP_IMAGES: Record<StepImage, ImageSourcePropType> = {
  'figura-4': require('../../assets/stretches/figura-4.webp'),
};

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
            {s.img && s.img !== steps[i - 1]?.img && <StepPhoto src={STEP_IMAGES[s.img]} />}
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
      {step.img && <StepPhoto src={STEP_IMAGES[step.img]} />}
      {steps[run.i + 1] && <Txt muted style={{ fontSize: 13 }}>Després: {steps[run.i + 1].text}</Txt>}
      <Row>
        <Button small variant="secondary" title="‹ Anterior" disabled={run.i === 0} onPress={() => go(run.i - 1)} />
        <Button small variant="secondary" title="Següent ›" onPress={() => go(run.i + 1)} />
        <Button small variant="ghost" title="Parar" onPress={() => go(-1)} />
      </Row>
    </View>
  );
}

function StepPhoto({ src }: { src: ImageSourcePropType }) {
  return (
    <View style={{ width: '100%', maxWidth: 360, aspectRatio: 3 / 2, alignSelf: 'center', borderRadius: 10, overflow: 'hidden' }}>
      <Image source={src} resizeMode="contain" accessibilityLabel="Foto de l’estirament" style={{ width: '100%', height: '100%' }} />
    </View>
  );
}
