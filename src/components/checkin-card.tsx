'use no memo';
// Recordatori de les mesures de la setmana (pes, cintura, pit i foto) a l'inici.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { Button, Card, Notice, Row } from '@/components/ui';
import { useStore } from '@/data/store';
import { checkinText, weeklyCheckin } from '@/logic/checkin';
import { lastPhotoDate, photosSupported } from '@/logic/photos';

export function CheckinCard({ today }: { today: string }) {
  const { state } = useStore();
  // undefined = encara no se sap (o no hi ha fotos en este navegador): no es demana la foto
  const [lastPhoto, setLastPhoto] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (!photosSupported()) return;
    let alive = true;
    lastPhotoDate().then(
      (d) => alive && setLastPhoto(d),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [today]);
  const c = weeklyCheckin(state, today, lastPhoto);
  if (!c || state.active) return null;
  return (
    <Card>
      <Notice tone="first">{checkinText(c)}</Notice>
      <Row style={{ flexWrap: 'wrap' }}>
        <Button small title={c.weight || c.waist || c.chest ? '📏 Apuntar mesures i foto' : '📸 Fer la foto'} onPress={() => router.push('/cos')} />
      </Row>
    </Card>
  );
}
