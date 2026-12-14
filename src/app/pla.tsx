// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { router } from 'expo-router';

import { SPLITS, type SplitId } from '@/data/splits';
import { View } from 'react-native';

import { Button, Card, H2, Label, Row, Screen, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { getDays, GENERAL_WARMUP, LOAD_LABEL, RULES , getExercise, getPlace} from '@/data/plan';
import { useDayName, useStore } from '@/data/store';
import { BLOCK_META, blockKind, blockWeeks } from '@/logic/blocks';
import { ExerciseImage } from '@/components/exercise-image';
import { TechniqueBox } from '@/components/technique';
import { fmtSeconds } from '@/logic/format';

export default function Pla() {
  const c = useColors();
  const dayName = useDayName();
  const { state } = useStore();
  const meta = BLOCK_META[blockKind(state.block)];
  const weeks = blockWeeks(state.block);
  return (
    <Screen>
      <Button title="✎ Editar exercicis del pla" onPress={() => router.push('/editar-pla')} />
      <Button variant="secondary" title="🗺️ El teu camí: evolució prevista" onPress={() => router.push('/cami')} />
      <Button variant="secondary" title="Canviar a un pla de 3, 4 o 5 dies" onPress={() => router.push('/ajustos')} />
      <Card>
        <Label>
          Bloc {state.block} · {meta.title}
        </Label>
        {state.block > 1 && <Txt>{meta.summary}</Txt>}
        {meta.changes.map((t) => (
          <Txt key={t} muted style={{ fontSize: 13 }}>
            • {t}
          </Txt>
        ))}
        <Txt>{SPLITS[(state.split ?? 3) as SplitId].title}: {getDays().length} entrenaments que es van alternant ({getDays().map((d) => d.key).join(' → ')}), uns 65–80 min per sessió comptant l’escalfament i els estiraments. Es pot canviar en Ajustos.</Txt>
        <Txt muted>Objectiu: quedar definit amb un pes semblant: perdre panxa i guanyar múscul alhora, sobretot pit (va primer i té més sèries). Mira la cintura i la força més que la bàscula.</Txt>
      </Card>

      <Card>
        <H2>Setmanes del bloc</H2>
        {weeks.map((w) => (
          <Row key={w.week} style={{ alignItems: 'flex-start', paddingVertical: 4, borderTopWidth: w.week > 1 ? 1 : 0, borderColor: c.border }}>
            <Txt style={{ width: 70, fontWeight: '700' }}>Setm. {w.week}</Txt>
            <View style={{ flex: 1 }}>
              <Txt>
                {w.goal} · <Txt style={{ fontWeight: '700' }}>RIR {w.rir}</Txt>
              </Txt>
              <Txt muted style={{ fontSize: 13 }}>{w.weight}</Txt>
            </View>
          </Row>
        ))}
      </Card>

      <Card>
        <H2>Regles</H2>
        {RULES.map((r) => {
          // A un lloc sense barra ni màquines (p. ex. casa), la regla de quant pujar només parla de manuelles i pes corporal
          const place = getPlace();
          const onlyDumbbells = place && !place.equipment.some((e) => e === 'barra' || e.startsWith('maq-') || e === 'politja' || e === 'premsa');
          const text = onlyDumbbells && r.startsWith('Quant pujar')
            ? 'Quant pujar: manuelles +1–2 kg per mà. Quan arribes a les manuelles més pesades que tens, puja repeticions, baixa més lent o passa a una variant més difícil. En els exercicis sense pes, puja repeticions o passa a una variant més difícil.'
            : r;
          return <Txt key={r} style={{ fontSize: 14 }}>• {text}</Txt>;
        })}
      </Card>

      <Card>
        <H2>Escalfament general</H2>
        {GENERAL_WARMUP.map((w) => (
          <Txt key={w} style={{ fontSize: 14 }}>• {w}</Txt>
        ))}
      </Card>

      {getDays().map((d) => (
        <Card key={d.key}>
          <Label>Dia {d.key}</Label>
          <H2>{dayName(d.key)}</H2>
          {d.exercises.map((ex, i) => (
            <View key={ex.id} style={{ gap: 2, paddingTop: 8, borderTopWidth: 1, borderColor: c.border }}>
              <Txt style={{ fontWeight: '700' }}>
                {i + 1}. {ex.name}
              </Txt>
              {ex.from && (
                <Txt muted style={{ fontSize: 13 }}>
                  ⇄ En lloc de «{getExercise(ex.from)?.name ?? ex.from}»{getPlace() ? ` (a ${getPlace()!.name})` : ''}
                </Txt>
              )}
              <ExerciseImage id={ex.id} height={160} style={{ marginVertical: 4 }} />
              <TechniqueBox id={ex.id} />
              <Txt muted style={{ fontSize: 13 }}>
                {ex.sets} × {ex.repMin}–{ex.repMax}
                {ex.kind === 'time' ? ' s' : ex.perSide ? ' per cama' : ''} · descans {fmtSeconds(ex.restSec)} · inici {ex.start}
              </Txt>
              <Txt muted style={{ fontSize: 13 }}>Pes: {LOAD_LABEL[ex.load]}</Txt>
              {ex.warmup.map((w, j) => (
                <Txt key={j} muted style={{ fontSize: 13 }}>Escalfament {j + 1}: {w}</Txt>
              ))}
              {ex.cue && <Txt style={{ fontSize: 13 }}>💡 {ex.cue}</Txt>}
              {ex.alternative && <Txt muted style={{ fontSize: 13 }}>↔︎ {ex.alternative}</Txt>}
            </View>
          ))}
        </Card>
      ))}
      <Txt muted style={{ fontSize: 11, textAlign: 'center' }}>
        Imatges dels exercicis: Free Exercise DB (domini públic). Toca una imatge per a parar-la.
      </Txt>
    </Screen>
  );
}
