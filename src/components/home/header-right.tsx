'use no memo';
// Dalt a la dreta de l'inici: com vas esta setmana (anell) i accés directe a Ajustos.
import { router } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useColors } from '@/constants/theme';
import { useStore } from '@/data/store';
import { mondayKey } from '@/logic/stats';
import { workoutsThisWeek } from '@/logic/schedule';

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

/** Títol de l'inici: la icona de l'app (la manuella) al costat de «Gym». */
export function HomeHeaderTitle() {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityRole="header">
      <Image source={require('../../../assets/images/logo.png')} style={{ width: 32, height: 32, borderRadius: 9 }} accessibilityIgnoresInvertColors />
      <Text style={{ color: c.text, fontSize: 20, fontWeight: '800', letterSpacing: 0.3 }}>Gym</Text>
    </View>
  );
}
