import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';

import { Button, Card, H2, Label, Notice, Row, Screen, Toggle, Txt } from '@/components/ui';
import { Spacing, useColors } from '@/constants/theme';
import { useStore } from '@/data/store';
import { confirm } from '@/logic/confirm';
import { daysBetween, formatDate, localDateKey } from '@/logic/dates';
import {
  addPhoto,
  deletePhoto,
  downloadBlob,
  listPhotos,
  photosSupported,
  pickPhoto,
  POSE_LABEL,
  type PhotoMeta,
  type Pose,
} from '@/logic/photos';

type Photo = PhotoMeta & { url: string; blob: Blob };
const POSES: Pose[] = ['front', 'side', 'back'];

export default function Fotos() {
  const c = useColors();
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [pose, setPose] = useState<Pose>('front');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pick, setPick] = useState<{ a: string | null; b: string | null }>({ a: null, b: null });
  const supported = photosSupported();
  const { trial } = useStore();

  const reload = useCallback(async () => {
    try {
      const list = await listPhotos();
      setPhotos((old) => {
        old?.forEach((p) => URL.revokeObjectURL(p.url));
        return list;
      });
    } catch {
      setError('No s’han pogut llegir les fotos.');
      setPhotos([]);
    }
  }, []);

  useEffect(() => {
    if (!supported) return;
    let alive = true;
    listPhotos().then(
      (list) => alive && setPhotos(list),
      () => {
        if (!alive) return;
        setError('No s’han pogut llegir les fotos.');
        setPhotos([]);
      },
    );
    return () => {
      alive = false;
    };
  }, [supported]);

  if (!supported) {
    return (
      <Screen>
        <Txt>Les fotos de progrés només funcionen en l’app web (navegador).</Txt>
      </Screen>
    );
  }

  const add = async () => {
    const file = await pickPhoto();
    if (!file) return;
    setBusy(true);
    try {
      await addPhoto(file, pose, localDateKey(new Date()));
      await reload();
    } catch {
      setError('No s’ha pogut guardar la foto (pot ser que el mòbil estiga ple).');
    }
    setBusy(false);
  };

  const ofPose = (photos ?? []).filter((p) => p.pose === pose);
  const dates = [...new Set(ofPose.map((p) => p.date))];
  const a = ofPose.find((p) => p.date === (pick.a ?? dates[0]));
  const b = ofPose.find((p) => p.date === (pick.b ?? dates.at(-1)));
  const last = photos?.at(-1);
  const since = last ? daysBetween(last.date, localDateKey(new Date())) : null;

  return (
    <Screen>
      <Card>
        <Txt muted style={{ fontSize: 13 }}>
          Fes-te fotos cada 2 setmanes: mateix lloc, mateixa llum, en dejú i amb la mateixa roba. Es guarden només en este mòbil i no van a la
          còpia de seguretat: descarrega les que vulgues conservar.
        </Txt>
        {since != null && since >= 14 && <Notice tone="warn">Fa {since} dies de l’última foto: toca fer-ne una!</Notice>}
        <Row style={{ flexWrap: 'wrap' }}>
          {POSES.map((p) => (
            <Toggle key={p} label={POSE_LABEL[p]} value={pose === p} onChange={() => setPose(p)} />
          ))}
        </Row>
        {trial ? (
          <Notice tone="keep">En mode prova no es poden afegir ni esborrar fotos (es guardarien de veritat).</Notice>
        ) : (
          <Button title={busy ? 'Guardant…' : `📷 Afegir foto (${POSE_LABEL[pose].toLowerCase()})`} disabled={busy} onPress={add} />
        )}
        {error && <Notice tone="warn">{error}</Notice>}
      </Card>

      {a && b && a.id !== b.id && (
        <Card>
          <H2>Abans i ara</H2>
          <Row style={{ alignItems: 'flex-start' }}>
            {[a, b].map((p) => (
              <View key={p.id} style={{ flex: 1, gap: 4 }}>
                <Image source={{ uri: p.url }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 10 }} resizeMode="cover" />
                <Txt muted style={{ fontSize: 12, textAlign: 'center', textTransform: 'capitalize' }}>{formatDate(p.date + 'T12:00:00')}</Txt>
              </View>
            ))}
          </Row>
          <Txt muted style={{ fontSize: 12 }}>Toca una data de baix per a triar quines comparar (primer «Abans», després «Ara»).</Txt>
        </Card>
      )}

      <Label>{POSE_LABEL[pose]}</Label>
      {photos == null ? (
        <Txt muted>Carregant…</Txt>
      ) : ofPose.length === 0 ? (
        <Txt muted>Encara no hi ha fotos d’esta posició.</Txt>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }}>
          {[...ofPose].reverse().map((p) => {
            const role = p.date === (pick.a ?? dates[0]) ? 'Abans' : p.date === (pick.b ?? dates.at(-1)) ? 'Ara' : null;
            return (
              <View key={p.id} style={{ width: '31%', gap: 4 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Foto del ${formatDate(p.date + 'T12:00:00')}: triar per a comparar`}
                  onPress={() => setPick((s) => (s.a == null || (s.a && s.b) ? { a: p.date, b: null } : { a: s.a, b: p.date }))}>
                  <Image
                    source={{ uri: p.url }}
                    style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 8, borderWidth: role ? 2 : 0, borderColor: c.accent }}
                  />
                </Pressable>
                <Text style={{ color: c.textSecondary, fontSize: 11, textAlign: 'center' }}>
                  {p.date.split('-').reverse().join('/')}
                  {role ? ` · ${role}` : ''}
                </Text>
                <Row style={{ justifyContent: 'center', gap: 4 }}>
                  <Button small variant="ghost" title="⬇" onPress={() => downloadBlob(p.blob, `gym-foto-${p.date}-${p.pose}.jpg`)} />
                  {!trial && <Button
                    small
                    variant="ghost"
                    title="✕"
                    onPress={() => confirm('Esborrar foto', 'Esta foto s’esborrarà d’este mòbil.', 'Esborrar', () => deletePhoto(p.id).then(reload))}
                  />}
                </Row>
              </View>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
