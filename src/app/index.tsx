// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
"use no memo";

import { CARDIO_REST, isLegDay } from "@/logic/cardio";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";

import { BackupReminder } from "@/components/backup";
import { CheckinCard } from "@/components/checkin-card";
import { BlockCard } from "@/components/home/block-card";
import {
  BuildStamp,
  DayPicker,
  ExpressBox,
  HomeLinks,
  PlacePicker,
  SessionExercises,
} from "@/components/home/parts";
import { WhatsNew } from "@/components/whats-new";
import { WalkCard } from "@/components/walk-card";
import {
  Button,
  Card,
  H1,
  H2,
  Label,
  Notice,
  Row,
  Screen,
  Toggle,
  Txt,
} from "@/components/ui";
import { Spacing, useColors } from "@/constants/theme";
import {
  adaptToPlace,
  catalog,
  getBaseDays,
  getDays,
  getDay,
  getExercise,
  getPlace,
  kneeFriendly,
  muscleOf,
  type DayKey,
  type Exercise,
} from "@/data/plan";
import { expressSession, extraSession, joinCa, SHORT } from "@/logic/extra";
import { mondayKey } from "@/logic/stats";
import { planRestOfWeek } from "@/logic/week";
import { planTodayInfo } from "@/data/today";
import { activityType } from "@/data/activities";
import { fmtMinutes } from "@/logic/time";
import {
  blockFinished,
  deloadAdvice,
  isDeloadWeek,
  weekInfo,
} from "@/logic/blocks";
import { useDayName, useStore } from "@/data/store";
import { currentReview, waistDue } from "@/logic/body";
import {
  effectiveBlockWeek,
  formatDate,
  localDateKey,
  weekdayName,
} from "@/logic/dates";
import { monthlyDue } from "@/logic/monthly";
import { measureDayOf } from "@/logic/checkin";
import {
  dayAfter,
  isTrainingDay,
  nextDayKey,
  workoutsThisWeek,
} from "@/logic/schedule";

export default function Home() {
  const c = useColors();
  const {
    ready,
    state,
    startWorkout,
    setWeekDays,
    setPlace,
    trial,
    startTrial,
    setPlaceSwap,
    noteSwap,
  } = useStore();
  const dayName = useDayName();
  const today = new Date();
  const todayKey = localDateKey(today);
  const goalDays = Math.max(1, state.settings.trainingWeekdays.length);
  const bw = state.startDate
    ? effectiveBlockWeek(
        state.startDate,
        todayKey,
        state.workouts.map((w) => w.finishedAt),
        goalDays,
      )
    : { week: 1, lost: 0 };
  const week = bw.week;
  const info = weekInfo(week, state.block);
  const next = nextDayKey(state.workouts);
  const trainingToday = isTrainingDay(state.settings.trainingWeekdays, today);
  const goal = Math.max(1, state.settings.trainingWeekdays.length);

  const [picked, setPicked] = useState<DayKey | null>(null);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [deloadChoice, setDeload] = useState<boolean | null>(null);
  const [extraOpen, setExtraOpen] = useState(false);
  const [showSession, setShowSession] = useState(false);
  const dayKey = picked ?? next;
  const day = getDay(dayKey)!;
  const deload = deloadChoice ?? isDeloadWeek(week, state.block);

  // Drecera de la icona: «Entrenar» obri la sessió en marxa o comença la que toca
  const { accio } = useLocalSearchParams<{ accio?: string }>();
  useEffect(() => {
    if (!ready || accio !== "entrenar") return;
    router.setParams({ accio: undefined });
    if (!state.active)
      startWorkout(next, {
        quick: false,
        deload: isDeloadWeek(week, state.block),
      });
    router.push("/entrenament");
  }, [ready, accio]); // eslint-disable-line react-hooks/exhaustive-deps

  const finished = !!state.startDate && blockFinished(week, state.block);
  const advice = deloadAdvice(state.workouts, getDays(), today);

  if (!ready)
    return (
      <Screen>
        <Txt muted>Carregant…</Txt>
      </Screen>
    );

  const done = workoutsThisWeek(state.workouts, today);
  const lastAll = [...state.workouts].sort((a, b) =>
    b.finishedAt.localeCompare(a.finishedAt),
  )[0];
  const gapDays = lastAll
    ? Math.floor(
        (today.getTime() - new Date(lastAll.finishedAt).getTime()) / 86_400_000,
      )
    : 0;
  const last = [...state.workouts].sort((a, b) =>
    b.finishedAt.localeCompare(a.finishedAt),
  )[0];
  const lastPlan = [...state.workouts]
    .filter((w) => !w.extra)
    .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))[0];
  const trainedToday =
    last && localDateKey(new Date(last.finishedAt)) === todayKey;
  // Amb dia de mesures, el pes només es demana eixe dia (ho fa la targeta de mesures): no cal apuntar res cada dia
  const weighedToday =
    measureDayOf(state.settings) != null ||
    state.body.some((b) => b.date === todayKey && b.weight != null);
  // Amb mesures setmanals, la cintura ja es demana cada setmana (CheckinCard)
  const waist =
    measureDayOf(state.settings) == null ? waistDue(state, todayKey) : null;
  const review = currentReview(state, todayKey);
  const reviewPending =
    review && !("pending" in review) && !review.done ? review : null;

  // Setmana redissenyada: si esta setmana vas més o menys dies dels del pla
  const monday = mondayKey(today);
  const planDays = getDays().length;
  const weekDays =
    state.weekOverride?.week === monday ? state.weekOverride.days : null;
  const weekDone = state.workouts.filter(
    (w) => localDateKey(new Date(w.finishedAt)) >= monday,
  );
  const weekPlan =
    weekDays != null && weekDays !== planDays
      ? planRestOfWeek(getDays(), weekDone, weekDays, muscleOf)
      : null;
  const adapted = weekPlan?.sessions[0] ?? null;
  const weekGoal = weekDays ?? goal;
  const listEx = adapted ? adapted.exercises : day.exercises;
  // 75 min: no retalla res, afig pit i descansos més llargs (i cardio al final si no toquen cames)
  const long = minutes === 75;
  const fitMin = long ? null : minutes;
  const today_ = planTodayInfo(
    listEx,
    { quick: false, deload, minutes: fitMin, long },
    state,
  );
  // Temps previst de la sessió de hui sencera (sense retallar) en cada lloc
  const placeTime = (pl: (typeof state.places)[number]) => {
    let list: Exercise[] | undefined = listEx;
    if (pl.id !== state.placeId) {
      // El pla com seria en l'altre lloc (i, si esta setmana vas més o menys dies, la sessió redissenyada)
      const days = getBaseDays().map((d) => ({
        ...d,
        exercises: kneeFriendly(adaptToPlace(d.exercises, pl), pl),
      }));
      list =
        weekPlan && weekDays != null
          ? planRestOfWeek(days, weekDone, weekDays, muscleOf).sessions[0]
              ?.exercises
          : days.find((d) => d.key === dayKey)?.exercises;
    }
    if (!list?.length) return "";
    const sec = planTodayInfo(
      list,
      { quick: false, deload, minutes: null },
      state,
    ).estimateSec;
    return `${Math.max(1, Math.round(sec / 60))} min`;
  };
  const plannedOf = new Map(today_.items.map((it) => [it.ex.id, it]));

  const start = () => {
    if (adapted) {
      startWorkout(next, {
        quick: false,
        deload,
        minutes: fitMin,
        long,
        exercises: adapted.exercises,
        adapted: `Setmana de ${weekDays} dies · sessió ${weekPlan!.doneSessions + 1} de ${weekDays}`,
      });
      router.push("/entrenament");
      return;
    }
    startWorkout(dayKey, { quick: false, deload, minutes: fitMin, long });
    router.push("/entrenament");
  };

  // Inici simplificat: un dia d'entrenament, dalt el botó amb el lloc i la setmana; el detall de la sessió, plegat
  const simple = state.settings.simpleHome !== false;
  const simpleToday = simple && !state.active && trainingToday && !trainedToday;
  // Dia de descans o ja entrenat: el pròxim entrenament, plegat
  const simpleRest =
    simple && !state.active && (!trainingToday || !!trainedToday);

  // Canvis «només hui» que ja has repetit: es proposa fer-los sempre en este lloc
  const curPlace = state.places.find((x) => x.id === state.placeId);
  const baseIds = new Set(
    getBaseDays().flatMap((d) => d.exercises.map((e) => e.id)),
  );
  const repeatSwap =
    Object.entries(state.swapLog ?? {})
      .map(([k, n]) => {
        const [pl, rest] = k.split("|");
        const [from, to] = rest.split(">");
        return { pl, from, to, n, place: curPlace?.name ?? "" };
      })
      .find(
        (x) =>
          x.pl === state.placeId &&
          x.n >= 2 &&
          baseIds.has(x.from) &&
          curPlace?.swaps[x.from] !== x.to,
      ) ?? null;

  // Un dia que no tocava: sessió alternativa que no compta en la rotació
  const extra = extraSession({
    workouts: state.workouts,
    days: getDays(),
    all: catalog(),
    place: getPlace(),
    muscleOf,
  });
  const extraTime = planTodayInfo(
    extra.exercises,
    { quick: false, deload, minutes: null },
    state,
  ).estimateSec;
  const express = expressSession({
    all: catalog(),
    place: getPlace(),
    muscleOf,
    workouts: state.workouts,
  });
  const expressTime = planTodayInfo(
    express.exercises,
    { quick: false, deload, minutes: null },
    state,
  ).estimateSec;
  const startExpress = () => {
    startWorkout(next, {
      quick: false,
      deload,
      exercises: express.exercises,
      extra: express.label,
    });
    router.push("/entrenament");
  };
  const startExtra = () => {
    startWorkout(next, {
      quick: false,
      deload,
      exercises: extra.exercises,
      extra: extra.label,
    });
    router.push("/entrenament");
  };

  return (
    <Screen>
      <View style={{ gap: 2 }}>
        <Txt muted style={{ textTransform: "capitalize" }}>
          {weekdayName(today)}
        </Txt>
        <H1>
          {trainedToday
            ? "Entrenament fet! 💪"
            : trainingToday
              ? "Hui toca entrenar"
              : "Hui no és dia de gimnàs"}
        </H1>
        {!trainedToday && !trainingToday && (
          <Txt muted>
            Però si et ve de gust, pots entrenar igualment. Els teus dies es
            canvien en Ajustos.
          </Txt>
        )}
      </View>

      {/* Dia d'entrenament: el botó principal, dalt de tot (el detall i les opcions, més avall) */}
      {!state.active && trainingToday && !trainedToday && (
        <Card style={{ borderColor: c.accent, borderWidth: 1.5 }}>
          {simple && state.places.length > 1 && (
            <PlacePicker
              places={state.places}
              value={state.placeId}
              onPick={setPlace}
              timeOf={(id) => {
                const pl = state.places.find((x) => x.id === id);
                return pl ? placeTime(pl) : "";
              }}
            />
          )}
          <Button
            title={
              adapted
                ? "▶ Començar la sessió d’hui"
                : `▶ Començar: ${dayName(dayKey)}`
            }
            onPress={start}
            style={{ minHeight: 60 }}
          />
          <Txt muted style={{ fontSize: 13, textAlign: "center" }}>
            {`${today_.items.filter((it) => !("dropped" in it && it.dropped)).length} exercicis · uns ${fmtMinutes(today_.estimateSec)}${curPlace && !simple ? ` · ${curPlace.emoji} ${curPlace.name}` : ""}${simple ? ` · ${info.goal.toLowerCase()} (RIR ${info.rir})` : ". Lloc, temps i exercicis, més avall."}`}
          </Txt>
          {simple && (
            <Txt muted style={{ fontSize: 13 }} numberOfLines={3}>
              {today_.items
                .filter((it) => !("dropped" in it && it.dropped))
                .map((it) => `${it.ex.from ? "⇄ " : ""}${it.ex.name}`)
                .join(" · ")}
            </Txt>
          )}
          {simple && listEx.some((e) => e.from) && (
            <Txt muted style={{ fontSize: 12 }}>
              {`⇄ Amb el material d’ací, ${listEx.filter((e) => e.from).length === 1 ? "canvia 1 exercici" : `canvien ${listEx.filter((e) => e.from).length} exercicis`} pels que treballen els mateixos músculs.`}
            </Txt>
          )}
          {simple && repeatSwap && (
            <>
              <Notice tone="keep">
                {`🔁 Ja has canviat «${getExercise(repeatSwap.from)?.name ?? repeatSwap.from}» per «${getExercise(repeatSwap.to)?.name ?? repeatSwap.to}» ${repeatSwap.n} vegades${state.places.length > 1 ? ` a ${repeatSwap.place}` : ""}. Vols fer-ho sempre?`}
              </Notice>
              <Row>
                <Button
                  small
                  title="Sí, sempre"
                  onPress={() =>
                    setPlaceSwap(state.placeId, repeatSwap.from, repeatSwap.to)
                  }
                />
                <Button
                  small
                  variant="ghost"
                  title="No, només quan jo vulga"
                  onPress={() =>
                    noteSwap(
                      state.placeId,
                      repeatSwap.from,
                      repeatSwap.to,
                      true,
                    )
                  }
                />
              </Row>
            </>
          )}
          {simple && (
            <Row style={{ flexWrap: "wrap" }}>
              <Txt muted>Aquesta setmana:</Txt>
              {Array.from({ length: weekGoal }, (_, i) => (
                <View
                  key={i}
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    backgroundColor: i < done ? c.success : c.input,
                  }}
                />
              ))}
              <Txt muted>{`${done}/${weekGoal}`}</Txt>
            </Row>
          )}
          {simple && (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: showSession }}
              onPress={() => setShowSession((v) => !v)}
              style={{ paddingVertical: 4 }}
            >
              <Txt
                style={{
                  color: c.accent,
                  fontWeight: "600",
                  textAlign: "center",
                }}
              >
                {showSession
                  ? "▾ Amagar els detalls"
                  : "▸ Veure i ajustar: exercicis, dia, temps, descàrrega"}
              </Txt>
            </Pressable>
          )}
        </Card>
      )}

      {!state.active && !trainingToday && !trainedToday && (
        <Card>
          <Label>T’apetix moure’t hui?</Label>
          <Row>
            <Button
              style={{ flex: 1 }}
              title="🏋️ Gimnàs"
              variant={extraOpen ? "primary" : "secondary"}
              onPress={() => setExtraOpen((v) => !v)}
            />
            <Button
              style={{ flex: 1 }}
              variant="secondary"
              title="🏃 Altres"
              onPress={() => router.push("/activitats")}
            />
          </Row>
          {extraOpen && (
            <View style={{ gap: Spacing.sm }}>
              {simple && state.places.length > 1 && (
                <Row style={{ flexWrap: "wrap", gap: 6 }}>
                  <Txt muted>On?</Txt>
                  {state.places.map((pl) => (
                    <Toggle
                      key={pl.id}
                      label={`${pl.emoji} ${pl.name}`}
                      value={state.placeId === pl.id}
                      onChange={() => setPlace(pl.id)}
                    />
                  ))}
                </Row>
              )}
              <View
                style={{
                  gap: 4,
                  padding: Spacing.sm,
                  borderRadius: 12,
                  backgroundColor: c.input,
                }}
              >
                <Txt style={{ fontWeight: "700" }}>
                  ⏩ Avançar la sessió que toca
                </Txt>
                <Txt muted style={{ fontSize: 13 }}>
                  {`Fas hui el ${dayName(next)} i tot el calendari es desplaça: el pròxim dia de gimnàs et tocarà el ${dayName(dayAfter(next))}.`}
                </Txt>
                <Button
                  small
                  title={
                    adapted
                      ? "Avançar la sessió d’esta setmana"
                      : `Començar: ${dayName(next)}`
                  }
                  onPress={start}
                />
              </View>
              <View
                style={{
                  gap: 4,
                  padding: Spacing.sm,
                  borderRadius: 12,
                  backgroundColor: c.input,
                }}
              >
                <Txt style={{ fontWeight: "700" }}>
                  ✨ Sessió extra diferent
                </Txt>
                <Txt>{extra.label.replace("Extra: ", "Treballa ")}</Txt>
                <Txt muted style={{ fontSize: 13 }}>
                  {extra.exercises
                    .map(
                      (e) =>
                        `• ${e.name} · ${e.sets} × ${e.repMin}–${e.repMax}${e.kind === "time" ? " s" : ""}`,
                    )
                    .join("\n")}
                </Txt>
                <Txt muted style={{ fontSize: 13 }}>
                  {`Ve del que menys has fet esta setmana${extra.tired.length ? `, i deixa descansar ${joinCa(extra.tired.map((m) => SHORT[m]))}, que vas treballar fa poc` : ""}. Uns ${fmtMinutes(extraTime)}. No mou el calendari: el pròxim dia de gimnàs continuarà tocant el ${dayName(next)}.`}
                </Txt>
                <Button
                  small
                  title="Començar la sessió extra"
                  onPress={startExtra}
                />
              </View>
              <ExpressBox
                names={express.exercises.map((e) => e.name)}
                time={expressTime}
                next={dayName(next)}
                onStart={startExpress}
              />
            </View>
          )}
        </Card>
      )}

      {state.activeActivity && (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/activitats")}
        >
          <Notice tone="up">
            {`${activityType(state.activityTypes, state.activeActivity.typeId).emoji} ${activityType(state.activityTypes, state.activeActivity.typeId).name} ${state.activeActivity.endedAt ? "acabada · toca per a posar els km i guardar-la" : state.activeActivity.pausedAt ? "en pausa · toca per a continuar o acabar-la" : "en marxa · toca per a acabar-la"}`}
          </Notice>
        </Pressable>
      )}
      <WhatsNew />
      {!state.active && <BackupReminder />}
      {!state.active && monthlyDue(state, todayKey) && (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/revisio")}
        >
          <Notice tone="first">
            📋 Toca la revisió del mes: cintura, força, fotos i què ajustar.
            Toca ací (2 min).
          </Notice>
        </Pressable>
      )}

      {state.active && (
        <Card style={{ borderColor: c.accent, borderWidth: 1.5 }}>
          <H2>Tens un entrenament a mitges</H2>
          <Txt muted>
            {state.active.extra ?? dayName(state.active.dayKey)} · començat{" "}
            {formatDate(state.active.startedAt)}
          </Txt>
          <Button
            title="Continuar entrenament"
            onPress={() => router.push("/entrenament")}
          />
        </Card>
      )}

      <CheckinCard today={todayKey} />

      {(!weighedToday || waist != null || reviewPending) && (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/cos")}
        >
          <Card>
            <Label>Cos i hàbits</Label>
            {reviewPending && (
              <Notice tone="warn">
                📋 Toca la revisió del dia {reviewPending.day}: mira si cal
                ajustar les calories.
              </Notice>
            )}
            {waist != null && (
              <Notice tone="warn">
                📏 Toca mesurar la cintura (dia {waist} del bloc).
              </Notice>
            )}
            {!weighedToday && (
              <Txt>⚖️ Apunta el pes d’hui (en dejú) i com has dormit ›</Txt>
            )}
          </Card>
        </Pressable>
      )}

      {(!simpleToday ||
        (state.block === 1 && week > 4 && week < 7) ||
        info.deload ||
        gapDays >= 8 ||
        (!info.deload && advice.suggest && !finished && week >= 3) ||
        finished) && (
        <BlockCard
          week={week}
          lost={bw.lost}
          gapDays={gapDays}
          advice={advice}
          done={done}
          weekGoal={weekGoal}
        />
      )}

      {simpleRest && (
        <Button
          small
          variant="ghost"
          title={
            showSession
              ? "▾ Amagar el pròxim entrenament"
              : `▸ Veure el pròxim entrenament (${dayName(next)}${curPlace && placeTime(curPlace) ? ` · ${curPlace.emoji} ${placeTime(curPlace)}` : ""})`
          }
          onPress={() => setShowSession((v) => !v)}
        />
      )}
      {!state.active && (!(simpleToday || simpleRest) || showSession) && (
        <Card>
          {state.places.length > 1 && !simpleToday && (
            <>
              <Label>On entrenes hui?</Label>
              <PlacePicker
                places={state.places}
                value={state.placeId}
                onPick={setPlace}
                timeOf={(id) => {
                  const pl = state.places.find((x) => x.id === id);
                  return pl ? placeTime(pl) : "";
                }}
              />
              <Button
                small
                variant="ghost"
                title="🧰 Material i exercicis de cada lloc ›"
                onPress={() => router.push("/llocs")}
              />
              {listEx.some((e) => e.from) && (
                <Txt muted style={{ fontSize: 13 }}>
                  {`⇄ Amb el material d’ací, ${listEx.filter((e) => e.from).length === 1 ? "canvia 1 exercici" : `canvien ${listEx.filter((e) => e.from).length} exercicis`} pels que treballen els mateixos músculs.`}
                </Txt>
              )}
            </>
          )}
          {repeatSwap && !simpleToday && (
            <Notice tone="keep">
              {`🔁 Ja has canviat «${getExercise(repeatSwap.from)?.name ?? repeatSwap.from}» per «${getExercise(repeatSwap.to)?.name ?? repeatSwap.to}» ${repeatSwap.n} vegades${state.places.length > 1 ? ` a ${repeatSwap.place}` : ""}. Vols fer-ho sempre?`}
            </Notice>
          )}
          {repeatSwap && !simpleToday && (
            <Row>
              <Button
                small
                title="Sí, sempre"
                onPress={() =>
                  setPlaceSwap(state.placeId, repeatSwap.from, repeatSwap.to)
                }
              />
              <Button
                small
                variant="ghost"
                title="No, només quan jo vulga"
                onPress={() =>
                  noteSwap(state.placeId, repeatSwap.from, repeatSwap.to, true)
                }
              />
            </Row>
          )}
          <Label>Esta setmana vaig</Label>
          <Row style={{ flexWrap: "wrap", gap: 6 }}>
            {[2, 3, 4, 5].map((n) => (
              <Toggle
                key={n}
                label={`${n} dies`}
                value={(weekDays ?? planDays) === n}
                onChange={() => setWeekDays(monday, n === planDays ? null : n)}
              />
            ))}
          </Row>
          {weekPlan && (
            <Notice tone={weekPlan.sessions.length ? "keep" : "up"}>
              {weekPlan.sessions.length
                ? [
                    `Setmana de ${weekDays} dies en lloc de ${planDays}. Ja n’has fet ${weekPlan.doneSessions}; el que queda s’ha repartit en ${weekPlan.sessions.length} ${weekPlan.sessions.length === 1 ? "sessió" : "sessions"}, prioritzant els exercicis principals i els músculs que encara no has treballat:`,
                    ...weekPlan.sessions.map(
                      (ss, i) =>
                        `• ${i === 0 ? "Hui" : `Sessió ${i + 1}`}: ${ss.muscles.join(", ").toLowerCase()}`,
                    ),
                    ...(weekPlan.leftOut.length || weekPlan.leftOutAccessories
                      ? [
                          `No caben esta setmana: ${[...weekPlan.leftOut, ...(weekPlan.leftOutAccessories ? [`${weekPlan.leftOutAccessories} ${weekPlan.leftOutAccessories === 1 ? "accessori" : "accessoris"}`] : [])].join(", ")}.`,
                        ]
                      : []),
                    "La setmana que ve torna el pla normal.",
                  ].join("\n")
                : `Ja has fet els ${weekDays} entrenaments d’esta setmana. 💪 Si vols fer-ne un altre, tria «${planDays} dies».`}
            </Notice>
          )}
          {!adapted && <Label>Pròxim entrenament</Label>}
          {!adapted && <DayPicker value={dayKey} onPick={setPicked} />}
          {!adapted && dayKey === next && lastPlan && (
            <Txt muted>
              Et toca el {dayName(next)} perquè l’últim que vas fer va ser el{" "}
              {dayName(lastPlan.dayKey)}.
            </Txt>
          )}

          <Txt muted style={{ fontSize: 12, marginTop: Spacing.xs }}>
            Toca un exercici per a veure com es fa.
          </Txt>
          <SessionExercises list={listEx} planned={plannedOf} />

          {!adapted && (
            <Button
              small
              variant="ghost"
              title="⇄ Canviar algun exercici d’este dia"
              onPress={() =>
                router.push({
                  pathname: "/editar-pla",
                  params: { dia: dayKey },
                })
              }
            />
          )}

          <Label>Quant de temps tens?</Label>
          <Row style={{ flexWrap: "wrap" }}>
            {([null, 75, 60, 45, 30] as const).map((m) => (
              <Toggle
                key={String(m)}
                label={
                  m == null
                    ? "Tot el pla"
                    : m === 75
                      ? "75 min (pit extra)"
                      : `${m} min`
                }
                value={minutes === m}
                onChange={() => setMinutes(m)}
              />
            ))}
          </Row>
          <Txt muted style={{ fontSize: 13 }}>
            Durada estimada: {fmtMinutes(today_.estimateSec)}
            {state.workouts.some((w) => w.activeSec) ? " (al teu ritme)" : ""}.
            {fitMin != null && today_.changes.length === 0
              ? " Hi cap tot el pla."
              : ""}
          </Txt>
          {long && (
            <Notice tone="up">
              {`Sessió llarga: ${deload ? "en descàrrega no s’afig res, però tindràs" : "una sèrie més en els exercicis de pit i"} 30 s més de descans en els principals (per a moure més pes).${
                isLegDay(
                  listEx.map((e) => e.id),
                  muscleOf,
                )
                  ? ""
                  : " En acabar, 10–15 min d’el·líptica o bici suau."
              }`}
            </Notice>
          )}
          {fitMin != null && today_.changes.length > 0 && (
            <Notice tone="keep">
              {`Per a acabar en ${minutes} min es retalla el final i es mantenen els exercicis principals:\n`}
              {today_.changes.map((ch) => `• ${ch}`).join("\n")}
              {today_.fits ? "" : "\nTot i així anirà just: descansa el mínim."}
            </Notice>
          )}
          {minutes === 30 && (
            <ExpressBox
              names={express.exercises.map((e) => e.name)}
              time={expressTime}
              next={dayName(next)}
              onStart={startExpress}
            />
          )}
          <Row style={{ flexWrap: "wrap", marginTop: Spacing.xs }}>
            <Toggle label="Descàrrega" value={deload} onChange={setDeload} />
          </Row>
          <Button
            title={
              adapted
                ? "Començar la sessió d’hui"
                : `Començar: ${dayName(dayKey)}`
            }
            onPress={start}
          />
        </Card>
      )}

      {!state.active && <WalkCard />}
      {!state.active && !trainingToday && !trainedToday && (
        <Button
          variant="secondary"
          title="🧘 Dia de descans: mobilitat de 10 min"
          onPress={() => router.push("/mobilitat")}
        />
      )}
      {!state.active &&
        !trainingToday &&
        !trainedToday &&
        state.settings.cardio && (
          <Card>
            <Txt>{CARDIO_REST}</Txt>
            <Button
              small
              variant="secondary"
              title="Apuntar l’el·líptica o la bici ›"
              onPress={() =>
                router.push({
                  pathname: "/activitats",
                  params: { tipus: "eliptica" },
                })
              }
            />
          </Card>
        )}

      <HomeLinks />
      {!state.active && !trial && (
        <Button
          small
          variant="ghost"
          title="🧪 Fer una prova sense guardar"
          onPress={startTrial}
        />
      )}

      {last && (
        <Txt muted style={{ textAlign: "center", fontSize: 13 }}>
          Últim entrenament: {last.extra ?? dayName(last.dayKey)},{" "}
          {formatDate(last.finishedAt)} · {state.workouts.length} en total
        </Txt>
      )}
      <BuildStamp />
    </Screen>
  );
}
