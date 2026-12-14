'use no memo';
// Recordatori de les mesures de la setmana (pes, cintura i pit) a l'inici.
// La foto és secundària: no es demana ací, només es fa des del registre de Cos.
import { router } from 'expo-router';

import { Button, Card, Notice, Row } from '@/components/ui';
import { useStore } from '@/data/store';
import { checkinText, weeklyCheckin } from '@/logic/checkin';

export function CheckinCard({ today }: { today: string }) {
  const { state } = useStore();
  const c = weeklyCheckin(state, today, undefined);
  if (!c || state.active) return null;
  return (
    <Card>
      <Notice tone="first">{checkinText(c)}</Notice>
      <Row style={{ flexWrap: 'wrap' }}>
        <Button small title="📏 Apuntar mesures" onPress={() => router.push('/cos')} />
      </Row>
    </Card>
  );
}
