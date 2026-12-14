// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { useState } from 'react';
import { Linking, Pressable, Text, TextInput, View } from 'react-native';

import { TechniqueBox } from '@/components/technique';
import { videoSearchUrl } from '@/data/videos';
import { Button, Card, H2, Label, Notice, Row, Toggle, Txt } from '@/components/ui';
import { Spacing, useColors } from '@/constants/theme';
import { ExerciseImage, ExerciseThumb } from '@/components/exercise-image';
import { ExercisePicker } from '@/components/exercise-picker';
import { catalog, getDays, getExercise, getPlace, LOAD_LABEL, muscleOf, type Exercise } from '@/data/plan';
import { alternativesFor } from '@/data/equipment';
import { useStore } from '@/data/store';
import { loadCap } from '@/data/today';
import type { ActiveWorkout, DraftExercise, DraftSet } from '@/data/types';
import { fmtNum, fmtSeconds, parseNum } from '@/logic/format';
import { weightStep } from '@/logic/plates';
import { KNEE_CUE, lastKnee, loadsKnee } from '@/logic/knee';
import { capStep, lastLogs, stallAdvice, suggestFor } from '@/logic/progression';
import { restFor } from '@/logic/time';
import { BigInput } from './inputs';
import { PlateHint } from './plates';
import { targetReps, workIndex } from './session';

type NowProps = {
  active: ActiveWorkout;
  exIdx: number;
  setIdx: number;
  now: number;
  paused: boolean;
  onStart: () => void;
  onDone: () => void;
  onRepeat: () => void;
  onSkip: () => void;
  onDrop: () => void;
  onSwap: (ex: Exercise) => void;
  /** Triar un altre exercici per a fer ara (null = tornar a l'ordre del pla) */
  onChoose: (idx: number | null) => void;
  onChange: (fn: (e: DraftExercise) => DraftExercise, undoable?: boolean) => void;
};

const isWarmSet = (s: DraftSet | undefined) => s?.kind === 'warmup';

export function NowCard({ active, exIdx, setIdx, now, paused, onStart, onDone, onRepeat, onSkip, onDrop, onSwap, onChoose, onChange }: NowProps) {
  const c = useColors();
  const { state, setExerciseNote, setPlaceSwap, noteSwap } = useStore();
  const place = getPlace();
  const big = state.settings.bigText;
  const draft = active.exercises[exIdx];
  const ex = getExercise(draft.exerciseId)!;
  const cap = loadCap(ex);
  const set = draft.sets[setIdx];
  const history = lastLogs(state.workouts, ex.id);
  const suggestion = suggestFor(ex, history);
  // Al màxim de pes que tens: escala de passos (més lent, pausa, una sèrie més, variant)
  const ladder = capStep(ex, state.workouts, cap);
  // Genoll delicat: recordatori en els exercicis que el carreguen, i avís si l'última vegada va molestar
  const knee = state.settings.kneeCare && loadsKnee(ex, muscleOf) && !isWarmSet(draft.sets[setIdx]);
  const kneeSore = knee && lastKnee(state.workouts)?.v === 2;
  // Estancat en este exercici: què fer (apurar, reiniciar, una sèrie més o una variant)
  const stall = ladder || active.deload ? null : stallAdvice(ex, state.workouts, { cap, variant: alternativesFor(ex, place, catalog(), muscleOf)[0]?.name.toLowerCase() ?? null });
  const lastWork = history[0] ? Math.max(0, ...history[0].log.sets.filter((st) => st.kind !== 'warmup').map((st) => st.weight ?? 0)) || null : null;
  const running = !!set.startedAt && !paused;
  const setElapsed = set.startedAt ? Math.max(0, Math.floor((now - set.startedAt) / 1000)) : 0;
  const split = !!draft.splitSides;
  const unit = ex.kind === 'time' ? 's' : ex.perSide && !split ? 'reps/cama' : 'reps';
  const isWarm = set.kind === 'warmup';
  const warmTotal = draft.sets.filter((s) => s.kind === 'warmup').length;
  const workTotal = draft.sets.length - warmTotal;
  const k = workIndex(draft.sets, setIdx);
  const note = state.exerciseNotes[ex.id] ?? '';
  const [editNote, setEditNote] = useState(false);
  const [swapping, setSwapping] = useState<'list' | 'search' | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [showMore, setShowMore] = useState(false);
  // Canviar també al pla (per a sempre), si al teu gimnàs no es pot fer
  const [forever, setForever] = useState(false);
  const inPlan = getDays().some((d) => d.exercises.some((e) => e.id === ex.id));
  const swapTo = (alt: Exercise) => {
    setSwapping(null);
    // Per a sempre en este lloc: es guarda com a canvi del lloc (es pot desfer en Ajustos → Llocs)
    if (forever) setPlaceSwap(state.placeId, ex.from ?? ex.id, alt.id);
    // Només hui: s'apunta, i si es repeteix l'inici proposa fer-ho sempre
    else if (inPlan) noteSwap(state.placeId, ex.from ?? ex.id, alt.id);
    setForever(false);
    onSwap(alt);
  };
  const others = active.exercises
    .map((e, i) => ({ e, i }))
    .filter(({ e, i }) => i !== exIdx && e.sets.some((s) => !s.done));
  const manual = active.focus === exIdx;
  const used = active.exercises.map((e) => e.exerciseId);
  const muscle = muscleOf(ex.id);
  // Alternatives que es poden fer on estàs, primer les que recomanaria un entrenador per a este exercici
  const alternatives = alternativesFor(getExercise(ex.from ?? '') ?? ex, place, catalog(), muscleOf, used, getDays().flatMap((d) => d.exercises.map((e) => e.id))).slice(0, 6);
  const partner = draft.group
    ? active.exercises.filter((e, i) => i !== exIdx && e.group === draft.group).map((e) => getExercise(e.exerciseId)?.name)
    : [];

  const setField = (patch: Partial<DraftSet>) =>
    onChange((e) => ({ ...e, sets: e.sets.map((s, j) => (j === setIdx ? { ...s, ...patch } : s)) }));
  const repsPlaceholder = ex.kind === 'time' && set.startedAt ? String(setElapsed) : targetReps(ex, history, draft.sets, setIdx);

  return (
    <Card style={{ borderColor: isWarm ? c.warning : c.accent, borderWidth: 2 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Label>
          Ara · exercici {exIdx + 1} de {active.exercises.length}
          {manual ? ' · triat per tu' : ''}
          {draft.group ? ` · superserie ${draft.group}` : ''}
        </Label>
        <Txt muted style={{ fontSize: 13 }}>descans {fmtSeconds(restFor(ex, set.kind, state.settings.restScale))}</Txt>
      </Row>
      <H2 style={{ fontSize: big ? 25 : 21, lineHeight: big ? 31 : 27 }}>{ex.name}</H2>
      {(others.length > 0 || !draft.sets.some((s) => s.done)) && (
        <Row style={{ flexWrap: 'wrap' }}>
          {!draft.sets.some((s) => s.done) && (
            <Button small variant="secondary" title="⇄ Canviar exercici" onPress={() => setSwapping(swapping ? null : 'list')} />
          )}
          {others.length > 0 && (
          <Button
            small
            variant="secondary"
            title={choosing ? '✕ Tancar' : '☰ Fer-ne un altre ara'}
            onPress={() => setChoosing((v) => !v)}
          />
          )}
          {manual && <Button small variant="ghost" title="↩ Tornar a l’ordre del pla" onPress={() => onChoose(null)} />}
        </Row>
      )}
      {choosing && (
        <View style={{ gap: 6, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.border, paddingVertical: 8 }}>
          <Txt muted style={{ fontSize: 13 }}>Tria el que vols fer ara (per si la màquina està ocupada o prefereixes un altre ordre):</Txt>
          {others.map(({ e, i }) => {
            const o = getExercise(e.exerciseId);
            if (!o) return null;
            const doneN = e.sets.filter((s) => s.done && s.kind !== 'warmup').length;
            const totalN = e.sets.filter((s) => s.kind !== 'warmup').length;
            return (
              <Pressable
                key={`${e.exerciseId}-${i}`}
                accessibilityRole="button"
                accessibilityLabel={`Fer ara ${o.name}`}
                onPress={() => {
                  setChoosing(false);
                  onChoose(i);
                }}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, opacity: pressed ? 0.6 : 1 })}>
                <Text style={{ color: c.accent, fontWeight: '800', width: 18 }}>{i + 1}</Text>
                <ExerciseThumb id={o.id} size={40} />
                <View style={{ flex: 1 }}>
                  <Txt numberOfLines={1}>{o.name}</Txt>
                  <Txt muted style={{ fontSize: 12 }}>
                    {e.skipped ? 'Saltat' : `${doneN}/${totalN} sèries`}
                  </Txt>
                </View>
                <Txt style={{ color: c.accent, fontWeight: '700' }}>▶</Txt>
              </Pressable>
            );
          })}
        </View>
      )}
      {swapping === 'list' && (
        <View style={{ gap: 6, borderTopWidth: 1, borderColor: c.border, paddingTop: 8 }}>
          <Txt style={{ fontWeight: '700' }}>Canviar per un altre de {muscle?.toLowerCase() ?? 'la mateixa zona'}:</Txt>
          {inPlan && (
            <Row style={{ flexWrap: 'wrap', gap: 6 }}>
              <Toggle label="Només hui" value={!forever} onChange={() => setForever(false)} />
              <Toggle label={`Sempre${place ? ` a ${place.name}` : ''}`} value={forever} onChange={() => setForever(true)} />
            </Row>
          )}
          <Txt muted style={{ fontSize: 12 }}>
            {forever
              ? `Cada vegada que entrenes${place ? ` a ${place.name}` : ''} faràs el nou, amb les mateixes sèries i repeticions. L’historial de l’antic es manté i ho pots desfer en Ajustos → Llocs d’entrenament.`
              : 'Màquina ocupada? Canvia’l per a esta sessió; la pròxima vegada tornarà a eixir el del pla. Si només vols esperar, usa «Fer-ne un altre ara».'}
          </Txt>
          {alternatives.map((alt) => (
            <Pressable
              key={alt.id}
              accessibilityRole="button"
              accessibilityLabel={`Canviar per ${alt.name}`}
              onPress={() => swapTo(alt)}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, opacity: pressed ? 0.6 : 1 })}>
              <ExerciseThumb id={alt.id} size={40} />
              <View style={{ flex: 1 }}>
                <Txt>{alt.name}</Txt>
                <Txt muted style={{ fontSize: 12 }}>{LOAD_LABEL[alt.load]}</Txt>
              </View>
              <Txt style={{ color: c.accent }}>⇄</Txt>
            </Pressable>
          ))}
          <Row>
            <Button small variant="secondary" title="🔍 Buscar un altre" onPress={() => setSwapping('search')} />
            <Button small variant="ghost" title="Cancel·lar" onPress={() => setSwapping(null)} />
          </Row>
        </View>
      )}
      {swapping === 'search' && (
        <ExercisePicker
          title={`Canviar «${ex.name}» per…`}
          exclude={used}
          place={place}
          muscle={muscle}
          onPick={swapTo}
          onCancel={() => setSwapping(null)}
        />
      )}
      {partner.length > 0 && <Txt muted style={{ fontSize: 13 }}>🔗 Alterna amb: {partner.join(', ')} (sense descans entre ells)</Txt>}
      {history.length === 0 && !isWarm && k === 0 && (
        <Notice tone="first">
          {`🆕 Primera vegada: mira la foto i «Com es fa» (davall). La 1a sèrie és per a aprendre el moviment; ${ex.load === 'corporal' ? 'no cal posar pes: només compten les repeticions.' : `ajusta el pes a partir de la 2a.${/tanteja/i.test(ex.start) ? '' : ` Inici recomanat: ${ex.start}.`}`}`}
        </Notice>
      )}
      <Txt style={big ? { fontSize: 18, lineHeight: 24 } : undefined}>
        <Txt style={{ fontWeight: '800', color: isWarm ? c.warning : c.accent, fontSize: big ? 18 : 15 }}>
          {isWarm
            ? `Escalfament ${setIdx + 1} de ${warmTotal}`
            : set.kind === 'drop'
              ? 'Sèrie descendent'
              : `Sèrie ${k + 1} de ${workTotal}`}
        </Txt>
        {isWarm ? ' · suau, sense cansar-te' : ` · objectiu ${ex.repMin}–${ex.repMax} ${unit}`}
      </Txt>
      {suggestion.pain && <Notice tone="warn">⚠︎ L’últim dia vas marcar molèstia. Comença suau.</Notice>}
      {!kneeSore && suggestion.tone === 'up' && suggestion.weight != null && Math.min(suggestion.weight, cap ?? Infinity) > (lastWork ?? 0) && !draft.sets.some((st) => st.done && st.kind !== 'warmup') && (
        <View style={{ padding: Spacing.sm, borderRadius: 12, backgroundColor: c.success, gap: 2 }}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: big ? 22 : 19 }}>
            {`⬆︎ Hui puges a ${fmtNum(Math.min(suggestion.weight, cap ?? Infinity))} kg${ex.load === 'manuelles' ? ' per mà' : ''}`}
          </Text>
          <Text style={{ color: '#fff', fontSize: 13 }}>
            {lastWork != null ? `L’últim dia: ${fmtNum(lastWork)} kg. ` : ''}
            {isWarm ? 'Les sèries d’escalfament ja estan calculades per a este pes.' : 'Si no ix bé la 1a sèrie, torna al pes d’abans.'}
          </Text>
        </View>
      )}
      {knee && !draft.sets.some((st) => st.done && st.kind !== 'warmup') && kneeSore && (
        <Notice tone="warn">🦵 L’última vegada el genoll va molestar: hui un 10 % menys de pes (ja posat) i menys recorregut. Si torna a molestar, canvia l’exercici amb «⇄ Canviar».</Notice>
      )}
      {knee && <Txt muted style={{ fontSize: big ? 15 : 13 }}>{KNEE_CUE}</Txt>}
      {stall && !isWarm && !draft.sets.some((st) => st.done && st.kind !== 'warmup') && <Notice tone="keep">{stall.text}</Notice>}
      {k === 0 && !isWarm && !ladder && !stall && !kneeSore && history.length > 0 && !(cap != null && suggestion.weight != null && suggestion.weight > cap) && <Notice tone={suggestion.tone}>{suggestion.text}</Notice>}
      {ladder && !isWarm && (!draft.sets.some((st) => st.done && st.kind !== 'warmup') ? (
        <Notice tone={ladder.step === 5 ? 'up' : 'keep'}>
          {`🪜 ${ladder.title}\n${ladder.text}`}
        </Notice>
      ) : (
        ladder.cue && <Txt style={{ fontSize: big ? 17 : 15, fontWeight: '700', color: c.accent }}>{ladder.cue}</Txt>
      ))}

      {cap != null && (parseNum(set.weight) ?? 0) > cap && (
        <Notice tone="warn">
          {`${place?.name ?? 'Ací'}: tens ${ex.load === 'barra' ? `la barra fins a ${fmtNum(cap)} kg amb discos` : `manuelles fins a ${fmtNum(cap)} kg`}. Segur que són ${set.weight} kg? Si n’has comprat més, canvia-ho en Ajustos → Llocs d’entrenament.`}
        </Notice>
      )}
      <Row>
        <BigInput
          big={big}
          label={ex.load === 'corporal' ? 'Pes extra (kg)' : 'Pes (kg)'}
          value={set.weight}
          placeholder={ex.load === 'corporal' ? '0' : '—'}
          step={weightStep(ex)}
          onChange={(t) => setField({ weight: t })}
        />
        {!split && (
          <BigInput
            big={big}
            label={ex.kind === 'time' ? 'Segons' : 'Reps'}
            value={set.reps}
            placeholder={repsPlaceholder}
            step={ex.kind === 'time' ? 5 : 1}
            onChange={(t) => setField({ reps: t })}
          />
        )}
      </Row>
      {split && (
        <Row>
          <BigInput big={big} label="Esquerra" value={set.reps} placeholder={repsPlaceholder} step={1} onChange={(t) => setField({ reps: t })} />
          <BigInput
            big={big}
            label="Dreta"
            value={set.right ?? ''}
            placeholder={set.reps || repsPlaceholder}
            step={1}
            onChange={(t) => setField({ right: t })}
          />
        </Row>
      )}
      <PlateHint ex={ex} weight={set.weight || ''} cfg={state.settings.plates} />

      {set.startedAt ? (
        <View style={{ alignItems: 'center', paddingVertical: 4 }}>
          <Txt muted style={{ fontSize: 12 }}>{ex.kind === 'time' ? 'Aguantant…' : 'Sèrie en marxa'}</Txt>
          <Text
            accessibilityRole="timer"
            style={{ color: running ? c.accent : c.textSecondary, fontSize: big ? 56 : 44, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
            {fmtSeconds(setElapsed)}
          </Text>
          {ex.kind === 'time' && setElapsed >= ex.repMax && (
            <Txt style={{ color: c.success, fontWeight: '700' }}>Objectiu de {ex.repMax} s complit!</Txt>
          )}
        </View>
      ) : null}

      {set.startedAt ? (
        <Button title="✓ Sèrie feta" onPress={onDone} style={{ minHeight: big ? 72 : 60 }} />
      ) : (
        ex.kind === 'time' ? (
          <Row>
            <Button style={{ flex: 1, minHeight: big ? 72 : 60 }} title="▶ Començar" onPress={onStart} />
            <Button style={{ flex: 1, minHeight: big ? 72 : 60 }} variant="secondary" title="✓ Ja feta" onPress={onDone} />
          </Row>
        ) : (
          <Row>
            <Button style={{ flex: 2, minHeight: big ? 72 : 60 }} title="✓ Sèrie feta" onPress={onDone} />
            <Button style={{ flex: 1, minHeight: big ? 72 : 60 }} variant="secondary" title="⏱ Crono" onPress={onStart} />
          </Row>
        )
      )}

      {/* Com es fa: foto, vídeo i tècnica (davall dels botons perquè la sèrie es marque sense moure la pantalla) */}
      <ExerciseImage id={ex.id} height={big ? 150 : 170} />
      {history.length === 0 && (
        <Button
          small
          variant="secondary"
          title="▶ Veure vídeo de com es fa"
          onPress={() => Linking.openURL(videoSearchUrl(ex.id, ex.name)).catch(() => {})}
        />
      )}
      <TechniqueBox key={`${ex.id}-${history.length === 0}`} id={ex.id} initiallyOpen={history.length === 0 && k === 0 && !isWarm} />

      {note && !editNote ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Editar la nota de l’exercici" onPress={() => setEditNote(true)}>
          <Notice tone="first">📝 {note}</Notice>
        </Pressable>
      ) : editNote ? (
        <View style={{ gap: 6 }}>
          <TextInput
            autoFocus
            accessibilityLabel="Nota de l’exercici"
            value={note}
            onChangeText={(t) => setExerciseNote(ex.id, t)}
            placeholder="Seient a l’altura 4, agarre ample…"
            placeholderTextColor={c.textSecondary}
            style={{ color: c.text, backgroundColor: c.input, borderRadius: 10, padding: 10, fontSize: 15 }}
          />
          <Button small variant="secondary" title="Fet" onPress={() => setEditNote(false)} />
        </View>
      ) : null}


      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showMore }}
        onPress={() => setShowMore((v) => !v)}
        style={{ paddingVertical: 4 }}>
        <Txt style={{ color: c.accent, fontWeight: '600' }}>{showMore ? '▾' : '▸'} Més opcions: repetir, descendent, saltar, al fallo, molèstia, nota</Txt>
      </Pressable>
      {showMore && (
        <View style={{ gap: Spacing.xs }}>
      <Row style={{ flexWrap: 'wrap' }}>
          <Button small variant="secondary" title="↻ Repetir sèrie" onPress={onRepeat} />
          {!isWarm && !(ex.load === 'corporal' && !((parseNum(set.weight) ?? 0) > 0)) && <Button small variant="secondary" title="↓ Descendent" onPress={onDrop} />}
          <Button small variant="secondary" title="⏭ Saltar exercici" onPress={onSkip} />
        </Row>
      <Row style={{ flexWrap: 'wrap', gap: Spacing.xs }}>
          {!isWarm && ex.kind === 'reps' && (
            <Toggle label="Al fallo" value={set.kind === 'failure'} onChange={(v) => setField({ kind: v ? 'failure' : undefined, rir: v ? 0 : set.rir })} />
          )}
          {ex.perSide && <Toggle label="Cada costat a part" value={split} onChange={(v) => onChange((e) => ({ ...e, splitSides: v }))} />}
          <Toggle label="Molèstia" value={draft.pain} onChange={(v) => onChange((e) => ({ ...e, pain: v }))} />
          {!note && !editNote && <Toggle label="📝 Nota" value={false} onChange={() => setEditNote(true)} />}
        </Row>
        </View>
      )}
    </Card>
  );
}

/** Pes de la sèrie descendent: un 20 % menys, arredonit. */
export function dropWeight(weight: string, step: number): string {
  const w = parseNum(weight);
  if (w == null || w <= 0) return weight;
  return String(Math.max(0, Math.round((w * 0.8) / step) * step)).replace('.', ',');
}
