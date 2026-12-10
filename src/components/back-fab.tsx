import { router, usePathname, useSegments, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useColors } from '@/constants/theme';

/** Pantalla on es torna si no hi ha historial (p. ex. després d'obrir l'app o d'actualitzar-la). */
const PARENT: Record<string, Href> = {
  'exercicis/[id]': '/exercicis',
  'progres/[exerciseId]': '/progres',
  'historial/[id]': '/historial',
  'editar-pla': '/pla',
  fotos: '/cos',
  records: '/progres',
  objectius: '/progres',
  llocs: '/ajustos',
};

function goBack(route: string) {
  if (router.canGoBack()) router.back();
  else router.replace(PARENT[route] ?? '/');
}

/** Pantalles on el botó flotant taparia botons importants: allí va dalt, a la capçalera. */
const NO_FAB = ['entrenament'];

/** Botó discret de la capçalera (només on no hi ha el flotant). */
export function HeaderBack({ route }: { route: string }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Tornar a la pàgina anterior"
      onPress={() => goBack(route)}
      hitSlop={10}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', paddingRight: 12, paddingVertical: 6, opacity: pressed ? 0.5 : 1 })}>
      <Text style={{ color: c.accent, fontSize: 26, lineHeight: 28, marginTop: -2 }}>‹</Text>
      <Text style={{ color: c.accent, fontSize: 16, fontWeight: '600', marginLeft: 4 }}>Arrere</Text>
    </Pressable>
  );
}

/** Espai que deixa el botó flotant al final de cada pantalla, perquè no tape res. */
export const BACK_FAB_SPACE = 72;

/**
 * Botó «Arrere» flotant, a baix a l'esquerra (on arriba el polze). S'amaga mentre baixes la
 * pàgina i torna en pujar o en arribar al final. Si hi ha el cronòmetre de descans, va damunt.
 */
export function BackFab({ hidden, raised }: { hidden: boolean; raised: boolean }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const route = useSegments().join('/');
  const [anim] = useState(() => new Animated.Value(1));
  const show = !hidden;

  useEffect(() => {
    Animated.timing(anim, { toValue: show ? 1 : 0, duration: 180, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [show, anim]);

  if (pathname === '/' || NO_FAB.includes(route)) return null;

  return (
    <Animated.View
      pointerEvents={show ? 'box-none' : 'none'}
      style={{
        position: 'absolute',
        left: 16,
        bottom: insets.bottom + (raised ? 132 : 18),
        opacity: anim,
        transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
      }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tornar a la pàgina anterior"
        onPress={() => goBack(route)}
        hitSlop={8}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          height: 48,
          paddingLeft: 14,
          paddingRight: 18,
          borderRadius: 24,
          backgroundColor: c.accent,
          opacity: pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }],
          ...(Platform.OS === 'web'
            ? ({ boxShadow: '0 6px 18px rgba(0,0,0,0.22), 0 2px 4px rgba(0,0,0,0.12)' } as object)
            : { shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 6 }),
        })}>
        <Text style={{ color: c.accentText, fontSize: 26, lineHeight: 28, marginTop: -3, fontWeight: '600' }}>‹</Text>
        <Text style={{ color: c.accentText, fontSize: 16, fontWeight: '700' }}>Arrere</Text>
      </Pressable>
    </Animated.View>
  );
}
