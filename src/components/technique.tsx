import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { techniqueOf } from '@/data/technique';

/** «Com es fa»: músculs, punts clau i errors típics (plegable). */
export function TechniqueBox({ id, initiallyOpen = false }: { id: string; initiallyOpen?: boolean }) {
  const c = useColors();
  const [open, setOpen] = useState(initiallyOpen);
  const tq = techniqueOf(id);
  if (!tq) return null;
  return (
    <View style={{ gap: 4 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen((v) => !v)}>
        <Txt style={{ color: c.accent, fontWeight: '600', fontSize: 14 }}>{open ? '▾' : '▸'} Com es fa</Txt>
      </Pressable>
      {open && (
        <View style={{ gap: 3, backgroundColor: c.input, borderRadius: 10, padding: 10 }}>
          <Txt style={{ fontSize: 13 }}>
            <Txt style={{ fontWeight: '700', fontSize: 13 }}>Treballa: </Txt>
            {tq.muscles}
          </Txt>
          {tq.points.map((p, i) => (
            <Txt key={p} style={{ fontSize: 13 }}>
              {i + 1}. {p}
            </Txt>
          ))}
          <Txt style={{ fontWeight: '700', fontSize: 13, marginTop: 4, color: c.warning }}>Errors típics</Txt>
          {tq.errors.map((e) => (
            <Txt key={e} muted style={{ fontSize: 13 }}>
              ✕ {e}
            </Txt>
          ))}
        </View>
      )}
    </View>
  );
}
