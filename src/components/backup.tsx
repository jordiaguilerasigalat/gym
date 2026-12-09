import { Platform, View } from 'react-native';

import { Button, Card, H2, Txt } from '@/components/ui';
import { Spacing, useColors } from '@/constants/theme';
import { useStore } from '@/data/store';
import { localDateKey } from '@/logic/dates';
import { backupJson, shareOrSaveFile } from '@/logic/export';
import { exportPhotos } from '@/logic/photos';
import { BACKUP_REMINDER_DAYS, daysSinceBackup, isInstalled } from '@/logic/storage';

/** Fa la còpia de seguretat (compartir o descarregar) i apunta la data. */
export function useBackup() {
  const { state, markBackup } = useStore();
  return async () => {
    const photos = await exportPhotos().catch(() => []);
    const ok = await shareOrSaveFile(`gym-copia-${localDateKey(new Date())}.json`, backupJson(state, photos), 'application/json');
    if (ok) markBackup();
    return ok;
  };
}

/** Avís a l'inici quan fa massa que no es fa còpia. */
export function BackupReminder() {
  const c = useColors();
  const { state, storageProtected } = useStore();
  const backup = useBackup();
  const days = daysSinceBackup(state.lastBackupAt);
  const trained = state.workouts.length;
  const due = trained >= 2 && (days == null || days >= BACKUP_REMINDER_DAYS);
  if (!due) return null;
  const risky = Platform.OS === 'web' && (storageProtected === false || !isInstalled());
  return (
    <Card style={{ borderColor: c.warning, borderWidth: 1.5 }}>
      <H2>Fes una còpia de seguretat</H2>
      <Txt muted style={{ fontSize: 13 }}>
        {days == null ? 'Encara no n’has fet cap' : `Fa ${days} dies de l’última`} i ja tens {trained} entrenaments guardats.
        {risky ? ' El navegador podria esborrar les dades si no obris l’app en uns dies.' : ''} Guarda-la a Drive o envia-te-la per correu.
      </Txt>
      <Button title="Fer la còpia ara" onPress={backup} />
    </Card>
  );
}

/** Franja fixa quan les dades no s'han pogut guardar o llegir. */
export function StorageBanner() {
  const c = useColors();
  const { saveError, loadError } = useStore();
  const backup = useBackup();
  if (!saveError && !loadError) return null;
  return (
    <View
      accessibilityRole="alert"
      style={{ backgroundColor: c.danger, padding: Spacing.md, gap: Spacing.sm, paddingBottom: Spacing.lg }}>
      <Txt style={{ color: '#fff', fontWeight: '700' }}>
        {loadError
          ? 'No s’han pogut llegir les dades guardades. No s’ha esborrat res: restaura una còpia en Ajustos.'
          : 'No s’han pogut guardar els últims canvis (pot ser que el mòbil estiga ple). Fes una còpia ara.'}
      </Txt>
      {saveError && <Button small variant="secondary" title="Fer còpia ara" onPress={backup} />}
    </View>
  );
}
