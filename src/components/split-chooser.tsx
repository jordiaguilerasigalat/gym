// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { useState } from 'react';
import { View } from 'react-native';

import { Button, Label, Notice, Row, Toggle, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { recommendedSplit, SPLITS, splitDays, weeklySets, type SplitId } from '@/data/splits';
import { useStore } from '@/data/store';
import { confirm } from '@/logic/confirm';

/** Tria del pla segons els dies per setmana, amb vista prèvia de cada dia i del volum per múscul. */
export function SplitChooser() {
  const c = useColors();
  const { state, applySplit } = useStore();
  const current = (state.split ?? 3) as SplitId;
  const recommended = recommendedSplit(state.settings.trainingWeekdays.length);
  const [picked, setShown] = useState<SplitId | null>(null);
  const shown = picked ?? recommended;
  const [done, setDone] = useState<string | null>(null);
  const days = splitDays(shown);
  const volume = weeklySets(days);
  const info = SPLITS[shown];

  return (
    <View style={{ gap: 8 }}>
      <Label>Pla segons els dies que vas</Label>
      {recommended !== current && (
        <Notice tone="warn">
          {`Vas ${state.settings.trainingWeekdays.length} dies, però el pla és de ${current}. Un entrenador et recomanaria el pla de ${recommended} dies: mira’l davall.`}
        </Notice>
      )}
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>
        {([3, 4, 5] as const).map((n) => (
          <Toggle
            key={n}
            label={`${n} dies${n === current ? ' (actual)' : n === recommended ? ' ★' : ''}`}
            value={shown === n}
            onChange={() => {
              setShown(n);
              setDone(null);
            }}
          />
        ))}
      </Row>
      <View style={{ backgroundColor: c.input, borderRadius: 12, padding: 12, gap: 6 }}>
        <Txt style={{ fontWeight: '800' }}>{info.title}</Txt>
        <Txt muted style={{ fontSize: 13 }}>{info.why}</Txt>
        <Txt muted style={{ fontSize: 13 }}>Dies recomanats: {info.weekdays} (mai més de 2 seguits).</Txt>
        {days.map((d) => (
          <View key={d.key} style={{ gap: 1, marginTop: 4 }}>
            <Txt style={{ fontWeight: '700', fontSize: 14 }}>
              {d.key} · {shown === 3 ? `Dia ${d.key}` : d.name}
              <Txt muted style={{ fontSize: 12 }}> · {d.focus}</Txt>
            </Txt>
            {d.exercises.map((e) => (
              <Txt key={e.id} muted style={{ fontSize: 12 }}>
                • {e.name}: {e.sets} × {e.repMin}–{e.repMax}
                {e.kind === 'time' ? ' s' : e.perSide ? ' per cama' : ''}
              </Txt>
            ))}
          </View>
        ))}
        <Txt style={{ fontWeight: '700', fontSize: 13, marginTop: 6 }}>Sèries per setmana i múscul</Txt>
        <Txt muted style={{ fontSize: 12 }}>
          {volume.map((v) => `${v.muscle} ${v.sets}`).join(' · ')}
        </Txt>
        <Txt muted style={{ fontSize: 12 }}>
          {shown === 3
            ? 'Fent A, B i C una vegada per setmana. Els bàsics treballen més músculs dels que compten ací.'
            : 'Objectiu per a guanyar múscul: 10–20 sèries en els grups grans; braços i bessons ja treballen també en els bàsics.'}
        </Txt>
      </View>
      {shown !== current ? (
        <Button
          title={`Canviar al pla de ${shown} dies`}
          onPress={() =>
            confirm(
              `Pla de ${shown} dies`,
              'Es canviaran els exercicis i els noms dels dies. L’historial i els rècords es mantenen, i els exercicis que ja feies continuen la seua progressió. Els canvis que hages fet en l’editor del pla es perdran.',
              'Canviar',
              () => {
                applySplit(shown);
                setDone(`Fet! Ara tens el pla de ${shown} dies. El pròxim entrenament serà l’A.`);
              },
            )
          }
        />
      ) : (
        <Txt muted style={{ fontSize: 13 }}>És el pla que tens ara.</Txt>
      )}
      {done && <Notice tone="up">{done}</Notice>}
    </View>
  );
}
