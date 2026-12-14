'use no memo';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';

import { Button, Card, H2, Label, Notice, Row, Screen, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { getDays } from '@/data/plan';
import { useStore } from '@/data/store';
import { addDays } from '@/logic/body';
import { formatDate, localDateKey } from '@/logic/dates';
import { lastMonthly, monthlyKey, monthlyReview, type MonthlyVerdict } from '@/logic/monthly';
import { listPhotos, photosSupported, POSE_LABEL, type PhotoMeta } from '@/logic/photos';

type Photo = PhotoMeta & { url: string };

const TONE: Record<MonthlyVerdict, 'up' | 'keep' | 'warn'> = {
  'molt-be': 'up',
  be: 'up',
  'menja-menys': 'keep',
  'massa-rapid': 'warn',
  constancia: 'warn',
  'falten-dades': 'keep',
};

const f1 = (n: number) => n.toFixed(1).replace('.', ',');
const diffTxt = (a: number | null, b: number | null, unit: string) =>
  a != null && b != null ? `${f1(a)} → ${f1(b)} ${unit} (${b - a > 0 ? '+' : ''}${f1(b - a)})` : b != null ? `${f1(b)} ${unit}` : 'sense dades';

/** Revisió de les últimes 4 setmanes: com vas cap a quedar definit i què canviar. */
export default function Revisio() {
  const c = useColors();
  const { state, markReview } = useStore();
  const [today] = useState(() => localDateKey(new Date()));
  const mains = getDays()
    .flatMap((d) => d.exercises)
    .filter((e, i, arr) => !e.accessory && e.kind === 'reps' && arr.findIndex((x) => x.id === e.id) === i);
  const r = monthlyReview(state, today, mains, Math.max(1, state.settings.trainingWeekdays.length));
  const last = lastMonthly(state);
  const doneToday = last === today;

  // Fotos: la més pròxima a l'inici del període i l'última (de la mateixa postura)
  const [photos, setPhotos] = useState<{ a: Photo; b: Photo } | null | undefined>(() => (photosSupported() ? undefined : null));
  useEffect(() => {
    if (!photosSupported()) return;
    let alive = true;
    listPhotos().then(
      (list) => {
        if (!alive) return;
        const sorted = [...list].sort((x, y) => x.date.localeCompare(y.date));
        const latest = sorted.at(-1);
        if (!latest) return setPhotos(null);
        const same = sorted.filter((p) => p.pose === latest.pose);
        const start = same.filter((p) => p.date <= addDays(r.from, 7)).at(-1) ?? null;
        setPhotos(start && start.id !== latest.id ? { a: start, b: latest } : null);
      },
      () => alive && setPhotos(null),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen>
      <Txt muted style={{ fontSize: 13 }}>
        Últimes 4 setmanes: {formatDate(`${r.from}T12:00:00`)} – {formatDate(`${r.to}T12:00:00`)}
        {last && !doneToday ? ` · última revisió: ${formatDate(`${last}T12:00:00`)}` : ''}
      </Txt>

      <Notice tone={TONE[r.verdict]}>{`${r.title}\n${r.text}`}</Notice>

      <Card>
        <H2>Les dades</H2>
        <Txt>📅 Sessions: {r.sessions.done} de {r.sessions.goal}</Txt>
        <Txt>📏 Cintura: {diffTxt(r.waist.before, r.waist.now, 'cm')}</Txt>
        <Txt>📐 Pit: {diffTxt(r.chest.before, r.chest.now, 'cm')}</Txt>
        <Txt>⚖️ Pes mitjà: {diffTxt(r.weight.before, r.weight.now, 'kg')}</Txt>
        <Txt>
          💪 Força: {r.strengthAvg == null ? 'encara no hi ha dos mesos per a comparar' : `${r.strengthAvg > 0 ? '+' : ''}${Math.round(r.strengthAvg)} % de mitjana`}
        </Txt>
        {r.strength.length > 0 && (
          <Txt muted style={{ fontSize: 13 }}>
            {r.strength.map((x) => `${x.name.split(' amb ')[0]}: ${x.pct > 0 ? '+' : ''}${x.pct} %`).join(' · ')}
          </Txt>
        )}
        {r.protein != null && <Txt>🥩 Proteïna: {Math.round(r.protein)} g/dia de mitjana (objectiu {state.settings.proteinTarget} g)</Txt>}
        {r.steps != null && <Txt>🚶 Passos: {Math.round(r.steps).toLocaleString('ca')} al dia</Txt>}
        <Txt muted style={{ fontSize: 12 }}>
          Força = millor 1RM estimat de cada exercici principal, comparat amb les 4 setmanes d’abans. La cintura és el millor indicador de greix.
        </Txt>
      </Card>

      <Card>
        <H2>Abans i ara</H2>
        {photos === undefined ? (
          <Txt muted>Carregant…</Txt>
        ) : photos ? (
          <>
            <Row style={{ alignItems: 'flex-start' }}>
              {[photos.a, photos.b].map((p) => (
                <View key={p.id} style={{ flex: 1, gap: 4 }}>
                  <Image source={{ uri: p.url }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 10, backgroundColor: c.input }} resizeMode="cover" />
                  <Label>{formatDate(`${p.date}T12:00:00`)}</Label>
                </View>
              ))}
            </Row>
            <Txt muted style={{ fontSize: 12 }}>{POSE_LABEL[photos.b.pose]}. Mateixa llum i postura per a comparar bé.</Txt>
          </>
        ) : (
          <Txt muted>
            No hi ha dues fotos per a comparar. Fes-ne una hui (de davant, amb la mateixa llum de sempre) i el mes que ve veuràs el canvi.
          </Txt>
        )}
        <Button small variant="secondary" title="📸 Fotos de progrés" onPress={() => router.push('/fotos')} />
      </Card>

      {r.verdict === 'falten-dades' || r.waist.now == null ? (
        <Button variant="secondary" title="📏 Apuntar pes i cintura" onPress={() => router.push('/cos')} />
      ) : null}
      {doneToday ? (
        <Notice tone="up">✓ Revisió feta. La pròxima, d’ací a 4 setmanes.</Notice>
      ) : (
        <Button
          title="✓ Revisat: la pròxima d’ací a 4 setmanes"
          onPress={() => {
            markReview(monthlyKey(today));
            router.back();
          }}
        />
      )}
    </Screen>
  );
}
