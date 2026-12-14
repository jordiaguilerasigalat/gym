'use no memo';
// Fotos de progrés des del registre del dia (amb la cintura i el pit): davant i perfil, un toc cada una.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { Button, Row, Txt } from '@/components/ui';
import { useStore } from '@/data/store';
import { addPhoto, pickPhoto, photosSupported, posesOn, type Pose } from '@/logic/photos';

const POSES: { pose: Pose; label: string }[] = [
  { pose: 'front', label: 'Davant' },
  { pose: 'side', label: 'Perfil' },
];

export function PhotoQuick({ date }: { date: string }) {
  const { trial } = useStore();
  const [done, setDone] = useState<Pose[]>([]);
  const [busy, setBusy] = useState<Pose | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!photosSupported()) return;
    let alive = true;
    posesOn(date).then(
      (p) => alive && setDone(p),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [date, tick]);
  if (!photosSupported() || trial) return null;

  const take = async (pose: Pose) => {
    setError(null);
    const file = await pickPhoto();
    if (!file) return;
    setBusy(pose);
    try {
      await addPhoto(file, pose, date);
      setTick((t) => t + 1);
    } catch {
      setError('No s’ha pogut guardar la foto (pot ser que el mòbil estiga ple).');
    }
    setBusy(null);
  };

  return (
    <>
      <Row style={{ flexWrap: 'wrap', alignItems: 'center' }}>
        <Txt style={{ fontWeight: '600' }}>📸 Foto:</Txt>
        {POSES.map(({ pose, label }) => (
          <Button
            key={pose}
            small
            variant={done.includes(pose) ? 'secondary' : 'primary'}
            title={busy === pose ? 'Guardant…' : done.includes(pose) ? `${label} ✓` : label}
            onPress={() => take(pose)}
          />
        ))}
        <Button small variant="ghost" title="Veure-les ›" onPress={() => router.push('/fotos')} />
      </Row>
      {error && <Txt style={{ fontSize: 13 }}>{error}</Txt>}
    </>
  );
}
