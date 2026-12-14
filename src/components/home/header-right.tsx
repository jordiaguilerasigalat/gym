'use no memo';
// Dalt a la dreta de l'inici: com vas esta setmana (anell) i accés directe a Ajustos.
import { router } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useColors } from '@/constants/theme';
import { useStore } from '@/data/store';
import { mondayKey } from '@/logic/stats';
import { workoutsThisWeek } from '@/logic/schedule';
import { localDateKey } from '@/logic/dates';
import { fmtNum } from '@/logic/format';
import { fmtWalkTime, walkWeek } from '@/logic/walks';

const SIZE = 34;
const STROKE = 4;

export function HomeHeaderRight() {
  const c = useColors();
  const { state, ready } = useStore();
  if (!ready) return null;
  const today = new Date();
  const override = state.weekOverride?.week === mondayKey(today) ? state.weekOverride.days : null;
  const goal = Math.max(1, override ?? state.settings.trainingWeekdays.length);
  const done = workoutsThisWeek(state.workouts, today);
  const r = (SIZE - STROKE) / 2;
  const len = 2 * Math.PI * r;
  const frac = Math.min(1, done / goal);
  const full = done >= goal;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginRight: 4 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Esta setmana: ${done} de ${goal} entrenaments. Obri l’historial`}
        onPress={() => router.push('/historial')}
        hitSlop={8}
        style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={SIZE} height={SIZE} style={{ position: 'absolute' }}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={r} stroke={c.border} strokeWidth={STROKE} fill="none" />
          {frac > 0 && (
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={r}
              stroke={full ? c.success : c.accent}
              strokeWidth={STROKE}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${len * frac} ${len}`}
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            />
          )}
        </Svg>
        <Text style={{ color: full ? c.success : c.text, fontSize: 11, fontWeight: '800' }}>{full ? '✓' : `${done}/${goal}`}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Ajustos" onPress={() => router.push('/ajustos')} hitSlop={8}>
        <Text style={{ fontSize: 24 }}>⚙️</Text>
      </Pressable>
    </View>
  );
}

/** Títol de l'inici: la icona de l'app (la manuella) al costat de «Gym», i les caminades de la setmana. */
export function HomeHeaderTitle() {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityRole="header">
        <Image source={require('../../../assets/images/logo.png')} style={{ width: 32, height: 32, borderRadius: 9 }} accessibilityIgnoresInvertColors />
        <Text style={{ color: c.text, fontSize: 20, fontWeight: '800', letterSpacing: 0.3 }}>Gym</Text>
      </View>
      <WalksWeek />
    </View>
  );
}

/** 🚶 Caminades d'esta setmana: quantes, km i temps. Toca per a obrir les activitats. */
function WalksWeek() {
  const c = useColors();
  const { state, ready } = useStore();
  if (!ready) return null;
  const now = new Date();
  const w = walkWeek(state.activities, mondayKey(now), localDateKey(now));
  const detail = w.count > 0 ? [w.km > 0 ? `${fmtNum(w.km)} km` : null, fmtWalkTime(w.minutes)].filter(Boolean).join(' · ') : 'esta setmana';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Caminades esta setmana: ${w.count}${w.count ? `, ${detail}` : ''}. Obri les activitats`}
      onPress={() => router.push('/activitats')}
      hitSlop={6}
      style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, backgroundColor: c.input }}>
      <Text style={{ color: c.text, fontSize: 13, fontWeight: '800' }}>
        🚶 {w.count} {w.count === 1 ? 'caminada' : 'caminades'}
      </Text>
      <Text style={{ color: c.textSecondary, fontSize: 11, fontWeight: '600' }}>{detail}</Text>
    </Pressable>
  );
}
