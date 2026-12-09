import { Pressable, Text, TextInput, View } from 'react-native';

import { Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { parseNum } from '@/logic/format';

const clean = (t: string) => t.replace(/[^0-9.,]/g, '');

/** Camp gran amb botons −/+ (targeta «Ara»). */
export function BigInput({
  label,
  value,
  placeholder,
  step,
  onChange,
  big,
}: {
  label: string;
  value: string;
  placeholder: string;
  step: number;
  onChange: (t: string) => void;
  big?: boolean;
}) {
  const c = useColors();
  const h = big ? 68 : 56;
  const bump = (dir: 1 | -1) => {
    const base = parseNum(value) ?? parseNum(placeholder) ?? 0;
    const next = Math.max(0, Math.round((base + dir * step) * 100) / 100);
    onChange(String(next).replace('.', ','));
  };
  const btn = (dir: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${dir > 0 ? 'Pujar' : 'Baixar'} ${label}`}
      onPress={() => bump(dir)}
      style={({ pressed }) => ({
        width: 40,
        height: h,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: c.input,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Text style={{ color: c.accent, fontSize: 24, fontWeight: '800' }}>{dir > 0 ? '+' : '−'}</Text>
    </Pressable>
  );
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
      <Txt muted style={{ fontSize: 12, textAlign: 'center' }}>{label}</Txt>
      <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
        {btn(-1)}
        <View style={{ flex: 1, minWidth: 0 }}>
          <TextInput
            accessibilityLabel={label}
            value={value}
            onChangeText={(t) => onChange(clean(t))}
            placeholder={placeholder}
            placeholderTextColor={c.textSecondary}
            keyboardType="decimal-pad"
            inputMode="decimal"
            selectTextOnFocus
            style={{
              width: '100%',
              height: h,
              borderRadius: 12,
              fontSize: big ? 30 : 24,
              fontWeight: '700',
              color: c.text,
              backgroundColor: c.input,
              textAlign: 'center',
            }}
          />
        </View>
        {btn(1)}
      </View>
    </View>
  );
}

/** Camp xicotet de la llista de sèries. */
export function SmallInput({
  value,
  placeholder,
  done,
  onChange,
  label,
}: {
  value: string;
  placeholder: string;
  done: boolean;
  onChange: (t: string) => void;
  label: string;
}) {
  const c = useColors();
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={(t) => onChange(clean(t))}
        placeholder={placeholder}
        placeholderTextColor={c.textSecondary}
        keyboardType="decimal-pad"
        inputMode="decimal"
        selectTextOnFocus
        style={{
          width: '100%',
          height: 44,
          borderRadius: 10,
          fontSize: 18,
          fontWeight: '600',
          color: c.text,
          backgroundColor: done ? c.successBg : c.input,
          textAlign: 'center',
        }}
      />
    </View>
  );
}

/** Fila de botons per a triar una opció (RIR, tipus de sèrie...). */
export function Chips<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T | null | undefined;
  onChange: (v: T) => void;
  label: string;
}) {
  const c = useColors();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={({ pressed }) => ({
              minWidth: 48,
              height: 44,
              paddingHorizontal: 10,
              borderRadius: 10,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? c.accent : c.input,
              opacity: pressed ? 0.7 : 1,
            })}>
            <Text style={{ color: on ? c.accentText : c.text, fontWeight: '700', fontSize: 15 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
