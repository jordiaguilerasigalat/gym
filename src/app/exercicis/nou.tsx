// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { ExerciseImage, useExercisePhoto } from '@/components/exercise-image';
import { Button, Card, Label, Notice, Row, Screen, Toggle, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { getDays, getExercise, MUSCLES, type Exercise, type LoadType, type Muscle } from '@/data/plan';
import { useStore } from '@/data/store';
import { confirm } from '@/logic/confirm';
import { deleteExercisePhoto, photosSupported, pickPhoto, setExercisePhoto } from '@/logic/photos';

const LOADS: { key: LoadType; label: string }[] = [
  { key: 'maquina', label: 'Màquina/politja' },
  { key: 'manuelles', label: 'Manuelles' },
  { key: 'barra', label: 'Barra' },
  { key: 'corporal', label: 'Pes corporal' },
];

/** Crear o editar un exercici propi (p. ex. una màquina del teu gimnàs que no està en la llista). */
export default function ExerciciPropi() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state, saveCustomExercise, deleteCustomExercise } = useStore();
  const editing = id ? state.customExercises.find((e) => e.id === id) ?? getExercise(id) : undefined;
  const [newId] = useState(() => `custom-${Date.now().toString(36)}`);
  const exId = editing?.id ?? newId;

  const [name, setName] = useState(editing?.name ?? '');
  const [muscle, setMuscle] = useState<Muscle>(editing?.muscle ?? 'Pit');
  const [load, setLoad] = useState<LoadType>(editing?.load ?? 'maquina');
  const [timed, setTimed] = useState(editing?.kind === 'time');
  const [cue, setCue] = useState(editing?.cue ?? '');
  const [msg, setMsg] = useState<string | null>(null);
  const photo = useExercisePhoto(exId);

  const inPlan = getDays().some((d) => d.exercises.some((e) => e.id === exId));
  const inHistory = state.workouts.some((w) => w.exercises.some((e) => e.exerciseId === exId));

  const save = () => {
    const n = name.trim();
    if (!n) return;
    const ex: Exercise = {
      ...(editing ?? {
        sets: 3,
        warmup: [],
        start: 'Tanteja amb un pes còmode',
      }),
      id: exId,
      name: n,
      muscle,
      load,
      kind: timed ? 'time' : 'reps',
      repMin: editing && (editing.kind === 'time') === timed ? editing.repMin : timed ? 30 : load === 'barra' ? 6 : 8,
      repMax: editing && (editing.kind === 'time') === timed ? editing.repMax : timed ? 45 : load === 'barra' ? 8 : 12,
      restSec: editing?.restSec ?? (load === 'barra' ? 120 : 90),
      increment: load === 'manuelles' ? 1 : load === 'corporal' ? 0 : editing?.increment ?? 2.5,
      cue: cue.trim() || undefined,
    } as Exercise;
    saveCustomExercise(ex);
    router.replace({ pathname: '/exercicis/[id]', params: { id: exId } });
  };

  const addPhoto = async () => {
    const f = await pickPhoto();
    if (!f) return;
    try {
      await setExercisePhoto(exId, f);
      setMsg(null);
    } catch {
      setMsg('No s’ha pogut guardar la foto.');
    }
  };

  const remove = () =>
    confirm('Esborrar exercici', `S’esborrarà «${name}» de la llista d’exercicis.`, 'Esborrar', () => {
      deleteCustomExercise(exId);
      deleteExercisePhoto(exId).catch(() => {});
      router.replace('/exercicis');
    });

  const input = { color: c.text, backgroundColor: c.input, borderRadius: 10, padding: 12, fontSize: 16 } as const;

  return (
    <>
      <Stack.Screen options={{ title: editing ? 'Editar exercici' : 'Exercici propi' }} />
      <Screen>
        <Card>
          <Label>Nom</Label>
          <TextInput
            accessibilityLabel="Nom de l’exercici"
            value={name}
            onChangeText={setName}
            placeholder="P. ex. Rem en màquina Technogym"
            placeholderTextColor={c.textSecondary}
            style={input}
          />
          <Label>Múscul principal</Label>
          <Row style={{ flexWrap: 'wrap', gap: 6 }}>
            {MUSCLES.map((m) => (
              <Toggle key={m} label={m} value={muscle === m} onChange={() => setMuscle(m)} />
            ))}
          </Row>
          <Label>Material</Label>
          <Row style={{ flexWrap: 'wrap', gap: 6 }}>
            {LOADS.map((l) => (
              <Toggle key={l.key} label={l.label} value={load === l.key} onChange={() => setLoad(l.key)} />
            ))}
          </Row>
          <Toggle label="Es fa per temps (segons)" value={timed} onChange={setTimed} />
        </Card>

        <Card>
          <Label>Com es fa (opcional)</Label>
          <TextInput
            accessibilityLabel="Com es fa"
            value={cue}
            onChangeText={setCue}
            multiline
            placeholder="Posició del seient, agarre, en què fixar-te…"
            placeholderTextColor={c.textSecondary}
            style={[input, { minHeight: 90, textAlignVertical: 'top' }]}
          />
          <Label>Foto (opcional)</Label>
          {photo ? <ExerciseImage id={exId} height={200} /> : <Txt muted style={{ fontSize: 13 }}>Fes-li una foto a la màquina per a reconéixer-la.</Txt>}
          {photosSupported() ? (
            <Row>
              <Button style={{ flex: 1 }} small variant="secondary" title={photo ? '📷 Canviar la foto' : '📷 Fer o triar una foto'} onPress={addPhoto} />
              {photo && <Button small variant="ghost" title="Llevar" onPress={() => deleteExercisePhoto(exId).catch(() => {})} />}
            </Row>
          ) : (
            <Txt muted style={{ fontSize: 13 }}>Les fotos només es poden guardar en l’app del mòbil.</Txt>
          )}
          <Txt muted style={{ fontSize: 12 }}>La foto es queda només en este mòbil (no va a la còpia de seguretat).</Txt>
          {msg && <Notice tone="warn">{msg}</Notice>}
        </Card>

        <Button title={editing ? 'Guardar els canvis' : 'Crear l’exercici'} disabled={!name.trim()} onPress={save} />
        {!editing && (
          <Txt muted style={{ fontSize: 13 }}>
            Després el pots afegir al teu pla (Pla → Editar) o a la sessió d’un dia («+ Afegir un exercici només per a hui»).
          </Txt>
        )}
        {editing && (
          <View style={{ gap: 6 }}>
            {inPlan || inHistory ? (
              <Txt muted style={{ fontSize: 13 }}>
                {inPlan ? 'Està en el teu pla: lleva’l del pla abans d’esborrar-lo.' : 'Ja l’has fet algun dia: es queda per a no perdre l’historial.'}
              </Txt>
            ) : (
              <Button variant="danger" title="Esborrar l’exercici" onPress={remove} />
            )}
          </View>
        )}
      </Screen>
    </>
  );
}
