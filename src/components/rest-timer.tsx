import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useColors } from '@/constants/theme';
import { fmtSeconds } from '@/logic/format';

export type RestState = { endsAt: number; total: number; label: string } | null;

/** Barra inferior amb el compte enrere del descans. Usa l'hora de finalització perquè no es desquadre. */
export function RestTimer({ rest, onChange }: { rest: RestState; onChange: (r: RestState) => void }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(Date.now());
  const buzzed = useRef(false);

  useEffect(() => {
    buzzed.current = false;
    if (!rest) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [rest]);

  const left = rest ? Math.ceil((rest.endsAt - now) / 1000) : 0;
  const finished = !!rest && left <= 0;

  useEffect(() => {
    if (finished && !buzzed.current) {
      buzzed.current = true;
      if (Platform.OS !== 'web') Vibration.vibrate([0, 400, 200, 400]);
      else (globalThis.navigator as { vibrate?: (p: number[]) => boolean } | undefined)?.vibrate?.([400, 200, 400]);
    }
  }, [finished]);

  if (!rest) return null;
  const progress = Math.min(1, Math.max(0, 1 - (rest.endsAt - now) / (rest.total * 1000)));

  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: finished ? c.success : c.card, borderColor: c.border, paddingBottom: 12 + insets.bottom },
      ]}>
      <View style={[styles.progress, { backgroundColor: c.border }]}>
        <View style={{ width: `${progress * 100}%`, height: '100%', backgroundColor: finished ? '#fff' : c.accent }} />
      </View>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: finished ? '#fff' : c.textSecondary, fontSize: 13 }} numberOfLines={1}>
            {finished ? 'Descans acabat' : `Descans · ${rest.label}`}
          </Text>
          <Text style={{ color: finished ? '#fff' : c.text, fontSize: 30, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
            {finished ? 'A per la següent!' : fmtSeconds(left)}
          </Text>
        </View>
        {!finished && (
          <>
            <TimerBtn label="−15" onPress={() => onChange({ ...rest, endsAt: rest.endsAt - 15_000 })} />
            <TimerBtn label="+15" onPress={() => onChange({ ...rest, endsAt: rest.endsAt + 15_000, total: rest.total + 15 })} />
          </>
        )}
        <TimerBtn label={finished ? 'Tancar' : 'Saltar'} onPress={() => onChange(null)} />
      </View>
    </View>
  );
}

function TimerBtn({ label, onPress }: { label: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.btn, { backgroundColor: c.input, opacity: pressed ? 0.7 : 1 }]}>
      <Text style={{ color: c.text, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 8,
  },
  progress: { height: 4, borderRadius: 2, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btn: { minWidth: 52, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
});
