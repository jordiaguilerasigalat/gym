import { useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BACK_FAB_SPACE, BackFab } from '@/components/back-fab';
import { MaxContentWidth, Spacing, useColors } from '@/constants/theme';

export function Screen({ children, footer, header, scrollRef }: { children: ReactNode; footer?: ReactNode; header?: ReactNode; scrollRef?: Ref<ComponentRef<typeof ScrollView>> }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  // El botó «Arrere» flotant s'amaga en baixar i torna en pujar o al final de la pàgina
  const [fabHidden, setFabHidden] = useState(false);
  const lastY = useRef(0);
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      {header}
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={50}
        onScroll={(e) => {
          const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
          const y = contentOffset.y;
          const atEnd = y + layoutMeasurement.height >= contentSize.height - 24;
          const dy = y - lastY.current;
          if (y < 40 || atEnd || dy < -6) setFabHidden(false);
          else if (dy > 6) setFabHidden(true);
          lastY.current = y;
        }}
        contentContainerStyle={{
          padding: Spacing.lg,
          paddingBottom: Spacing.xl + insets.bottom + (footer ? 120 : 0) + BACK_FAB_SPACE,
          gap: Spacing.md,
          width: '100%',
          maxWidth: MaxContentWidth,
          alignSelf: 'center',
        }}>
        {children}
      </ScrollView>
      {footer}
      <BackFab hidden={fabHidden} raised={!!footer} />
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }, style]}>{children}</View>
  );
}

type TxtProps = { children: ReactNode; style?: StyleProp<TextStyle>; muted?: boolean; numberOfLines?: number };

export function Txt({ children, style, muted, numberOfLines }: TxtProps) {
  const c = useColors();
  return (
    <Text numberOfLines={numberOfLines} style={[{ color: muted ? c.textSecondary : c.text, fontSize: 15, lineHeight: 21 }, style]}>
      {children}
    </Text>
  );
}

export function H1({ children }: { children: ReactNode }) {
  return <Txt style={{ fontSize: 26, lineHeight: 32, fontWeight: '800' }}>{children}</Txt>;
}

export function H2({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Txt style={[{ fontSize: 18, lineHeight: 24, fontWeight: '700' }, style]}>{children}</Txt>;
}

export function Label({ children }: { children: ReactNode }) {
  return (
    <Txt muted style={{ fontSize: 12, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' }}>
      {children}
    </Txt>
  );
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  small?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ title, onPress, variant = 'primary', small, disabled, style }: ButtonProps) {
  const c = useColors();
  const bg =
    variant === 'primary' ? c.accent : variant === 'secondary' ? c.input : variant === 'danger' ? c.danger : 'transparent';
  const fg = variant === 'primary' ? c.accentText : variant === 'danger' ? '#fff' : variant === 'ghost' ? c.accent : c.text;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
        style,
      ]}>
      <Text style={{ color: fg, fontWeight: '700', fontSize: small ? 14 : 16 }}>{title}</Text>
    </Pressable>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={[
        styles.toggle,
        { borderColor: value ? c.accent : c.border, backgroundColor: value ? c.accent + '22' : 'transparent' },
      ]}>
      <Text style={{ color: value ? c.accent : c.textSecondary, fontWeight: '600', fontSize: 14 }}>
        {value ? '✓ ' : ''}
        {label}
      </Text>
    </Pressable>
  );
}

export function Notice({ children, tone }: { children: ReactNode; tone: 'up' | 'keep' | 'warn' | 'first' }) {
  const c = useColors();
  const bg = tone === 'up' ? c.successBg : tone === 'warn' ? c.warningBg : c.input;
  const fg = tone === 'up' ? c.success : tone === 'warn' ? c.warning : c.text;
  return (
    <View style={{ backgroundColor: bg, borderRadius: 10, padding: Spacing.sm + 2 }}>
      <Text style={{ color: fg, fontSize: 14, lineHeight: 19 }}>{children}</Text>
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: Spacing.lg, gap: Spacing.sm },
  button: {
    minHeight: 48,
    paddingHorizontal: Spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSmall: { minHeight: 36, paddingHorizontal: Spacing.md, borderRadius: 10 },
  toggle: { borderWidth: 1.5, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 },
});
