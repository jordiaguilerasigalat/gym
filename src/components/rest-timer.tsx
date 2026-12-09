import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useColors } from '@/constants/theme';
import type { Alerts, RestTimerState } from '@/data/types';
import { beep, notify, scheduleRestNotice, vibrate } from '@/logic/alerts';
import { fmtSeconds } from '@/logic/format';

/**
 * Barra inferior del descans: compte enrere i, quan s'acaba, avisa (so, vibració, notificació)
 * i compta el temps que et passes. Usa l'hora de finalització, així no es desquadra.
 */
export function RestTimer({
  rest,
  alerts,
  onChange,
  top,
}: {
  rest: RestTimerState | null | undefined;
  alerts: Alerts;
  onChange: (r: RestTimerState | null) => void;
  /** Avís que es mostra just damunt del descans (p. ex. «exercici acabat») */
  top?: ReactNode;
}) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(() => Date.now());
  const warned = useRef(false);
  const buzzed = useRef(false);

  // Amb el mòbil bloquejat la pàgina s'adorm: l'avís el dona el service worker
  const swNotice = useRef(false);
  useEffect(() => {
    if (!alerts.notify) return;
    swNotice.current = scheduleRestNotice(rest ? rest.endsAt : null, rest?.next ? `Ara: ${rest.next}` : undefined);
  }, [rest, alerts.notify]);

  useEffect(() => {
    warned.current = false;
    buzzed.current = false;
    if (!rest) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 250);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [rest]);

  const left = rest ? Math.ceil((rest.endsAt - now) / 1000) : 0;
  const finished = !!rest && left <= 0;
  const warnNow = !!rest && left <= 10 && left > 0 && rest.total > 20;

  useEffect(() => {
    if (warnNow && !warned.current && alerts.warn10) {
      warned.current = true;
      if (alerts.sound) beep(1, 660);
    }
  }, [warnNow, alerts]);

  useEffect(() => {
    if (finished && !buzzed.current) {
      buzzed.current = true;
      if (alerts.sound) beep(3, 990);
      if (alerts.vibrate) vibrate([400, 200, 400]);
      if (alerts.notify && !swNotice.current) notify('Descans acabat', rest?.next ? `Ara: ${rest.next}` : 'A per la següent sèrie!');
    }
  }, [finished, alerts, rest]);

  if (!rest) return top ? <View style={[styles.bar, styles.wrap]}>{top}</View> : null;
  const over = Math.max(0, Math.floor((now - rest.endsAt) / 1000));
  const progress = Math.min(1, Math.max(0, 1 - (rest.endsAt - now) / (rest.total * 1000)));

  return (
    <View style={[styles.bar, styles.wrap]}>
    {top}
    <View
      style={[
        styles.bar,
        { position: 'relative', backgroundColor: finished ? c.success : c.card, borderColor: c.border, paddingBottom: 12 + insets.bottom },
      ]}>
      <View style={[styles.progress, { backgroundColor: c.border }]}>
        <View style={{ width: `${progress * 100}%`, height: '100%', backgroundColor: finished ? '#fff' : c.accent }} />
      </View>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: finished ? '#fff' : c.textSecondary, fontSize: 13 }} numberOfLines={1}>
            {finished ? 'Descans acabat · et passes' : 'Descans'}
            {rest.next ? ` · Ara: ${rest.next}` : ''}
          </Text>
          <Text style={{ color: finished ? '#fff' : c.text, fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
            {finished ? `+${fmtSeconds(over)}` : fmtSeconds(left)}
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
  wrap: { padding: 0, paddingTop: 0, paddingHorizontal: 0, borderTopWidth: 0, gap: 0 },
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
