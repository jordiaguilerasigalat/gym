import { GuidedRoutine, MOBILITY_STEPS } from '@/components/guided';
import { Card, H2, Screen, Txt } from '@/components/ui';

/** Rutina de mobilitat per als dies de descans. */
export default function Mobilitat() {
  return (
    <Screen>
      <Card>
        <H2>🧘 Mobilitat per al dia de descans</H2>
        <Txt muted style={{ fontSize: 14 }}>
          Uns 10 minuts, a casa i sense material. Afluixa malucs, esquena i espatles, que és el que més carreguen l’esquat, el pes mort i
          els presses. Res ha de fer mal: estira fins a notar tensió suau.
        </Txt>
      </Card>
      <Card>
        <GuidedRoutine title="Rutina guiada" steps={MOBILITY_STEPS} />
      </Card>
    </Screen>
  );
}
