// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, TextInput, View } from 'react-native';

import { BodyMap } from '@/components/body-map';

import { ExerciseImage, ExerciseThumb } from '@/components/exercise-image';
import { isPushup, PushupGuide } from '@/components/pushup-guide';
import { TechniqueBox } from '@/components/technique';
import { Button, Card, H2, Label, Notice, Screen, Toggle, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { catalog, getDays, getExercise, getPlace, LOAD_LABEL, muscleOf } from '@/data/plan';
import { canDo } from '@/data/equipment';
import { confirm } from '@/logic/confirm';
import { useDayName, useStore } from '@/data/store';
import { formatDate } from '@/logic/dates';
import { fmtSeconds } from '@/logic/format';
import { formatSets, lastLogs, suggestFor } from '@/logic/progression';
import { musclesFor } from '@/logic/muscles';
import { techniqueOf } from '@/data/technique';
import { videoSearchUrl } from '@/data/videos';

/** Fitxa d'un exercici: com es fa, com el tens en el pla i què vas fer l'últim dia. */
export default function ExerciciFitxa() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, setExerciseNote, setPlaceSwap } = useStore();
  const dayName = useDayName();
  const [showAll, setShowAll] = useState(false);
  const ex = getExercise(id);
  if (!ex) {
    return (
      <Screen>
        <Txt>No s’ha trobat este exercici.</Txt>
      </Screen>
    );
  }
  const days = getDays().filter((d) => d.exercises.some((e) => e.id === ex.id));
  const planned = days[0]?.exercises.find((e) => e.id === ex.id) ?? ex;
  const history = lastLogs(state.workouts, ex.id);
  const last = history[0];
  const suggestion = suggestFor(planned, history);
  const muscle = muscleOf(ex.id);
  // Només els que es poden fer on entrenes ara (amb l'opció de veure també els altres)
  const place = getPlace();
  const sameMuscle = catalog().filter((e) => e.id !== ex.id && muscle && muscleOf(e.id) === muscle);
  const here = place ? sameMuscle.filter((e) => canDo(e.id, place)) : sameMuscle;
  const hidden = sameMuscle.length - here.length;
  const similar = showAll ? sameMuscle : here;
  // Si està en el pla, es pot canviar per un altre en este lloc
  const swapFrom = place && days.length > 0 ? (planned.from ?? ex.id) : null;
  const swapTo = (to: { id: string; name: string }) => {
    if (!place || !swapFrom) return;
    confirm(
      `Canviar per «${to.name}»?`,
      `A ${place.emoji} ${place.name}, el pla farà «${to.name}» en lloc de «${ex.name}». Ho pots desfer a «Material i exercicis de cada lloc».`,
      'Canviar',
      () => {
        setPlaceSwap(place.id, swapFrom, to.id);
        router.replace({ pathname: '/exercicis/[id]', params: { id: to.id } });
      },
    );
  };
  const ofMuscle = !muscle ? '' : /^[aeiouàèéíòóú]/i.test(muscle) ? `d’${muscle.toLowerCase()}` : `de ${muscle.toLowerCase()}`;
  const mm = musclesFor(ex.id);
  const levels = Object.fromEntries([...mm.secondary.map((m) => [m, 0.4]), ...(mm.primary ? [[mm.primary, 1]] : [])]);
  const own = ex.id.startsWith('custom-');
  const hasTechnique = !!techniqueOf(ex.id);
  const unit = planned.kind === 'time' ? 's' : planned.perSide ? 'reps per costat' : 'reps';

  return (
    <>
      <Stack.Screen options={{ title: ex.name }} />
      <Screen>
        <Card>
          <H2>{ex.name}</H2>
          <Txt muted style={{ fontSize: 13 }}>
            {muscle ?? 'Altres'} · {LOAD_LABEL[ex.load]}
          </Txt>
          <ExerciseImage id={ex.id} height={230} showLabel />
          <TechniqueBox id={ex.id} initiallyOpen />
          {ex.cue && (
            <Txt style={{ fontSize: 14 }}>
              {own && !hasTechnique ? '📝 Com es fa: ' : '💡 '}
              {ex.cue}
            </Txt>
          )}
          {ex.alternative && <Txt muted style={{ fontSize: 13 }}>↔︎ {ex.alternative}</Txt>}
          <Button
            small
            variant="secondary"
            title="▶ Veure vídeo de com es fa"
            onPress={() => Linking.openURL(videoSearchUrl(ex.id, ex.name)).catch(() => {})}
          />
          {own && (
            <Button small variant="ghost" title="✎ Editar el meu exercici" onPress={() => router.push({ pathname: '/exercicis/nou', params: { id: ex.id } })} />
          )}
        </Card>

        {isPushup(ex.id) && <PushupGuide current={ex.id} />}

        {mm.primary && (
          <Card>
            <Label>Músculs que treballa</Label>
            <BodyMap
              levels={levels}
              height={180}
              legend={`Fosc: ${mm.primary.toLowerCase()}${mm.secondary.length ? ` · clar: ${mm.secondary.map((m) => m.toLowerCase()).join(', ')}` : ''}`}
            />
          </Card>
        )}

        <Card>
          <Label>{days.length ? `En el teu pla · ${days.map((d) => dayName(d.key)).join(', ')}` : 'No està en el teu pla'}</Label>
          <Txt>
            {planned.sets} sèries × {planned.repMin}–{planned.repMax} {unit} · descans {fmtSeconds(planned.restSec)}
          </Txt>
          {planned.warmup.map((w, i) => (
            <Txt key={i} muted style={{ fontSize: 13 }}>
              Escalfament {i + 1}: {w}
            </Txt>
          ))}
          <Notice tone={suggestion.tone}>{suggestion.text}</Notice>
          {last && (
            <Txt muted style={{ fontSize: 13 }}>
              Últim dia ({formatDate(last.workout.finishedAt)}): {formatSets(planned, last.log.sets)}
            </Txt>
          )}
          <TextInput
            accessibilityLabel={`Nota per a ${ex.name}`}
            value={state.exerciseNotes[ex.id] ?? ''}
            onChangeText={(t) => setExerciseNote(ex.id, t)}
            placeholder="📝 Nota que es recordarà (seient, agarre…)"
            placeholderTextColor={c.textSecondary}
            style={{ color: c.text, backgroundColor: c.input, borderRadius: 10, padding: 10, fontSize: 14 }}
          />
          {history.length > 0 && (
            <Button
              small
              variant="secondary"
              title="📈 Veure el progrés"
              onPress={() => router.push({ pathname: '/progres/[exerciseId]', params: { exerciseId: ex.id } })}
            />
          )}
        </Card>

        {(similar.length > 0 || hidden > 0) && (
          <Card>
            <Label>{place && !showAll ? `Altres ${ofMuscle} per a ${place.emoji} ${place.name}` : `Altres ${ofMuscle}`}</Label>
            {swapFrom && <Txt muted style={{ fontSize: 13 }}>Toca «⇄ Canviar» per a fer-lo en lloc d’este en el pla.</Txt>}
            {similar.length === 0 && <Txt muted>Cap altre es pot fer amb el material d’ací.</Txt>}
            {similar.map((e) => (
              <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Veure ${e.name}`}
                  onPress={() => router.push({ pathname: '/exercicis/[id]', params: { id: e.id } })}
                  style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4, opacity: pressed ? 0.6 : 1 })}>
                  <ExerciseThumb id={e.id} size={40} />
                  <View style={{ flex: 1 }}>
                    <Txt numberOfLines={2}>{e.name}</Txt>
                  </View>
                  {!swapFrom && <Txt muted>›</Txt>}
                </Pressable>
                {swapFrom && canDo(e.id, place) && <Button small variant="secondary" title="⇄ Canviar" onPress={() => swapTo(e)} />}
              </View>
            ))}
            {place && hidden > 0 && (
              <Toggle
                label={showAll ? `Mostrant també els que no es poden fer a ${place.name}` : `Mostrar també els altres (${hidden})`}
                value={showAll}
                onChange={setShowAll}
              />
            )}
          </Card>
        )}
      </Screen>
    </>
  );
}
