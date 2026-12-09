import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { StorageBanner } from '@/components/backup';
import { useColors } from '@/constants/theme';
import { StoreProvider, useStore } from '@/data/store';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Navigator() {
  const c = useColors();
  const { ready } = useStore();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  return (
    <View style={{ flex: 1 }}>
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: c.background },
        headerTintColor: c.text,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: c.background },
        headerBackTitle: 'Arrere',
      }}>
      <Stack.Screen name="index" options={{ title: 'Gym' }} />
      <Stack.Screen name="entrenament" options={{ title: 'Entrenament' }} />
      <Stack.Screen name="historial/index" options={{ title: 'Historial' }} />
      <Stack.Screen name="historial/[id]" options={{ title: 'Sessió' }} />
      <Stack.Screen name="pla" options={{ title: 'El meu pla' }} />
      <Stack.Screen name="progres/index" options={{ title: 'Progrés' }} />
      <Stack.Screen name="progres/[exerciseId]" options={{ title: 'Exercici' }} />
      <Stack.Screen name="cos" options={{ title: 'Cos i hàbits' }} />
      <Stack.Screen name="ajustos" options={{ title: 'Ajustos' }} />
      <Stack.Screen name="editar-pla" options={{ title: 'Editar el pla' }} />
    </Stack>
    <StorageBanner />
    </View>
  );
}

export default function RootLayout() {
  const scheme = useColorScheme();
  return (
    <SafeAreaProvider>
      <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
        <StoreProvider>
          <StatusBar style="auto" />
          <Navigator />
        </StoreProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
