'use no memo';
// Inici: la targeta del bloc (setmana, esforç, descàrrega, tornada després de dies sense entrenar, final de bloc).
import { View } from 'react-native';

import { Button, Card, H2, Label, Notice, Row, Txt } from '@/components/ui';
import { Spacing, useColors } from '@/constants/theme';
import { useStore } from '@/data/store';
import { BLOCK_META, blockFinished, blockKind, type deloadAdvice, weekInfo } from '@/logic/blocks';
import { confirm } from '@/logic/confirm';

type Props = {
  week: number;
  /** Setmanes amb poques sessions que no han comptat */
  lost: number;
  gapDays: number;
  advice: ReturnType<typeof deloadAdvice>;
  done: number;
  weekGoal: number;
};

export function BlockCard({ week, lost, gapDays, advice, done, weekGoal }: Props) {
  const c = useColors();
  const { state, startNextBlock } = useStore();
  const info = weekInfo(week, state.block);
  const finished = !!state.startDate && blockFinished(week, state.block);
  const nextKind = blockKind(state.block + 1);
  return (
    <Card>
      <Label>
        {state.startDate ? `Bloc ${state.block} · setmana ${week}` : BLOCK_META[blockKind(state.block)].title}
      </Label>
      <H2>{info.goal}</H2>
      <Txt>
        Esforç: <Txt style={{ fontWeight: '700' }}>RIR {info.rir}</Txt> · {info.weight}
      </Txt>
      {!state.startDate && <Txt muted>El bloc comença el dia que fas el primer entrenament.</Txt>}
      {state.block === 1 && week > 4 && week < 7 && (
        <Notice tone="keep">Has acabat el mes 1. Fes 2 setmanes més pujant càrregues i després una de descàrrega.</Notice>
      )}
      {info.deload && <Notice tone="warn">Setmana de descàrrega: 2 sèries per exercici i sense apurar.</Notice>}
      {gapDays >= 8 && (
        <Notice tone="keep">
          {`Fa ${gapDays} dies que no entrenes. No passa res: ${gapDays >= 15 ? 'hui els pesos proposats baixen una mica per a tornar sense risc, i en 1–3 sessions recuperaràs on estaves.' : 'continua on ho deixares, amb el següent dia de la rotació.'}`}
        </Notice>
      )}
      {lost > 0 && (
        <Txt muted style={{ fontSize: 12 }}>
          {`${lost} ${lost === 1 ? 'setmana amb poques sessions no ha comptat' : 'setmanes amb poques sessions no han comptat'}: el bloc avança només amb les setmanes entrenades.`}
        </Txt>
      )}
      {!info.deload && advice.suggest && !finished && week >= 3 && (
        <Notice tone="warn">
          Sembla que toca descansar: {advice.stalled.length >= 2 ? `${advice.stalled.join(', ')} no pugen i ja vas al límit` : ''}
          {advice.stalled.length >= 2 && advice.painCount >= 3 ? ', i ' : ''}
          {advice.painCount >= 3 ? `has marcat ${advice.painCount} molèsties en 2 setmanes` : ''}. Fes la pròxima sessió en descàrrega (activa
          «Descàrrega» abans de començar).
        </Notice>
      )}
      {finished && (
        <View style={{ gap: Spacing.sm }}>
          <Notice tone="up">
            Has acabat el bloc {state.block}! El pròxim és un {BLOCK_META[nextKind].title.toLowerCase()}. {BLOCK_META[nextKind].summary}
          </Notice>
          {BLOCK_META[nextKind].changes.map((t) => (
            <Txt key={t} muted style={{ fontSize: 13 }}>
              • {t}
            </Txt>
          ))}
          <Button
            title={`Començar el bloc ${state.block + 1}`}
            onPress={() =>
              confirm(
                `Bloc ${state.block + 1}`,
                'La setmana 1 començarà hui i el pla s’ajustarà. Podràs canviar-lo en el Pla. L’historial no s’esborra.',
                'Començar',
                startNextBlock,
              )
            }
          />
        </View>
      )}
      <Row style={{ marginTop: Spacing.xs, flexWrap: 'wrap' }}>
        <Txt muted>Aquesta setmana:</Txt>
        {Array.from({ length: weekGoal }, (_, i) => (
          <View key={i} style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: i < done ? c.success : c.input }} />
        ))}
        <Txt muted>
          {done}/{weekGoal}
        </Txt>
      </Row>
    </Card>
  );
}
