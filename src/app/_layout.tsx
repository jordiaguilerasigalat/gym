import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router, type ErrorBoundaryProps } from 'expo-router';
import { HomeHeaderRight, HomeHeaderTitle } from '@/components/home/header-right';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { HeaderBack } from '@/components/back-fab';
import { AutoBackupRunner, StorageBanner } from '@/components/backup';
import { Button } from '@/components/ui';
import { saveTextFile } from '@/logic/export';
import { confirm } from '@/logic/confirm';
import { ThemeChoice, useColors, useScheme } from '@/constants/theme';
import { StoreProvider, useStore } from '@/data/store';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Si alguna pantalla falla: missatge, tornar a provar i descarregar les dades tal com estan guardades. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const c = useColors();
  useEffect(() => {
    (globalThis as { __gymReady?: boolean }).__gymReady = true;
    if (typeof document !== 'undefined') document.getElementById('gym-splash')?.remove();
  }, []);
  const saveRaw = async () => {
    const raw = await AsyncStorage.getItem('gym/state/v1').catch(() => null);
    if (raw) await saveTextFile(`gym-dades-${new Date().toISOString().slice(0, 10)}.json`, raw, 'application/json');
  };
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ padding: 24, gap: 14, paddingTop: 60 }}>
      <Text style={{ color: c.text, fontSize: 24, fontWeight: '800' }}>Alguna cosa ha fallat 😕</Text>
      <Text style={{ color: c.textSecondary, fontSize: 15, lineHeight: 21 }}>
        Les teues dades continuen guardades. Torna-ho a provar; si torna a passar, descarrega les dades per si de cas.
      </Text>
      <Button title="Tornar a provar" onPress={retry} />
      <Button title="Descarregar les dades" variant="secondary" onPress={saveRaw} />
      <Text selectable style={{ color: c.textSecondary, fontSize: 12 }}>{error.message}</Text>
    </ScrollView>
  );
}

function Navigator() {
  const c = useColors();
  const { ready } = useStore();

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => {});
    // Avisa la pàgina que l'app ha arrancat (amaga el botó «Reparar»)
    (globalThis as { __gymReady?: boolean }).__gymReady = true;
    if (typeof document !== 'undefined') document.getElementById('gym-splash')?.remove();
  }, [ready]);

  return (
    <View style={{ flex: 1 }}>
    <Stack
      screenOptions={() => ({
        // El botó per a tornar és flotant (components/back-fab)
        headerLeft: () => null,
        headerBackVisible: false,
        headerStyle: { backgroundColor: c.background },
        headerTintColor: c.text,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: c.background },
        headerBackTitle: 'Arrere',
      })}>
      <Stack.Screen name="index" options={{ title: 'Gym', headerLeft: () => null, headerTitle: () => <HomeHeaderTitle />, headerRight: () => <HomeHeaderRight /> }} />
      <Stack.Screen name="entrenament" options={{ title: 'Entrenament', headerLeft: () => <HeaderBack route="entrenament" /> }} />
      <Stack.Screen name="historial/index" options={{ title: 'Historial' }} />
      <Stack.Screen name="historial/[id]" options={{ title: 'Sessió' }} />
      <Stack.Screen name="pla" options={{ title: 'El meu pla' }} />
      <Stack.Screen name="progres/index" options={{ title: 'Progrés' }} />
      <Stack.Screen name="progres/[exerciseId]" options={{ title: 'Exercici' }} />
      <Stack.Screen name="cos" options={{ title: 'Cos i hàbits' }} />
      <Stack.Screen name="ajustos" options={{ title: 'Ajustos' }} />
      <Stack.Screen name="editar-pla" options={{ title: 'Editar el pla' }} />
      <Stack.Screen name="fotos" options={{ title: 'Fotos de progrés' }} />
      <Stack.Screen name="exercicis/index" options={{ title: 'Exercicis' }} />
      <Stack.Screen name="exercicis/[id]" options={{ title: 'Exercici' }} />
      <Stack.Screen name="records" options={{ title: 'Rècords personals' }} />
      <Stack.Screen name="activitats" options={{ title: 'Altres activitats' }} />
      <Stack.Screen name="cami" options={{ title: 'El teu camí' }} />
      <Stack.Screen name="revisio" options={{ title: 'Revisió del mes' }} />
      <Stack.Screen name="mobilitat" options={{ title: 'Mobilitat' }} />
      <Stack.Screen name="llocs" options={{ title: 'Llocs d’entrenament' }} />
      <Stack.Screen name="objectius" options={{ title: 'Objectius' }} />
      <Stack.Screen name="exercicis/nou" options={{ title: 'Exercici propi' }} />
    </Stack>
    <TrialBar />
    <AutoBackupRunner />
    <StorageBanner />
    </View>
  );
}

function Themed({ children }: { children: ReactNode }) {
  const { state } = useStore();
  return (
    <ThemeChoice.Provider value={state.settings.theme ?? 'auto'}>
      <NavTheme>{children}</NavTheme>
    </ThemeChoice.Provider>
  );
}

function NavTheme({ children }: { children: ReactNode }) {
  const scheme = useScheme();
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {children}
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Themed>
          <Navigator />
        </Themed>
      </StoreProvider>
    </SafeAreaProvider>
  );
}

/** Barra fixa mentre dura el mode prova: res no es guarda i en eixir tornen les dades d'abans. */
function TrialBar() {
  const c = useColors();
  const { trial, endTrial } = useStore();
  if (!trial) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: c.warning }}>
      <Text style={{ flex: 1, color: '#000', fontWeight: '700', fontSize: 14 }}>🧪 Prova: no es guarda res</Text>
      <Button
        small
        variant="secondary"
        title="Eixir de la prova"
        onPress={() =>
          confirm('Eixir del mode prova', 'Tot el que has fet en la prova s’esborra i tornen les teues dades tal com estaven.', 'Eixir', () => {
            endTrial();
            router.replace('/');
          })
        }
      />
    </View>
  );
}
