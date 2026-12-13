import { useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';

import { Button, Card, H2, Txt } from '@/components/ui';
import { Spacing, useColors } from '@/constants/theme';
import { useStore } from '@/data/store';
import { localDateKey } from '@/logic/dates';
import { backupJson, shareOrSaveFile } from '@/logic/export';
import { exportPhotos } from '@/logic/photos';
import { autoBackupDue, sendAutoBackup } from '@/logic/autobackup';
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
        {risky ? ' El navegador podria esborrar les dades si no obris l’app en uns dies.' : ''}
      </Txt>
      <BackupHow />
      <Button title="📤 Guardar la còpia (1 toc)" onPress={backup} />
    </Card>
  );
}

/** Com guardar-la: s'obri el menú de compartir del mòbil */
export function BackupHow() {
  return (
    <Txt muted style={{ fontSize: 13 }}>
      S’obrirà el menú de compartir: tria «Drive» (Desa a Drive) o «WhatsApp» i envia-te-la a tu mateix. Si canvies de mòbil, la restaures en Ajustos.
    </Txt>
  );
}

/** Després d'entrenar, si fa una setmana o més de l'última còpia: un toc per a guardar-la. */
export function BackupAfterWorkout() {
  const { state } = useStore();
  const backup = useBackup();
  const days = daysSinceBackup(state.lastBackupAt);
  if (state.workouts.length < 2 || (days != null && days < BACKUP_REMINDER_DAYS)) return null;
  return (
    <Card>
      <H2>💾 Guarda la setmana</H2>
      <Txt muted style={{ fontSize: 13 }}>{days == null ? 'Encara no has fet cap còpia de seguretat.' : `Fa ${days} dies de l’última còpia.`}</Txt>
      <BackupHow />
      <Button title="📤 Guardar la còpia (1 toc)" onPress={backup} />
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

/**
 * Còpia automàtica al Drive (si està configurada): després de cada entrenament nou, i almenys
 * una vegada per setmana. Si falla (sense cobertura...), es torna a provar en tornar la connexió
 * o en obrir l'app.
 */
export function AutoBackupRunner() {
  const { state, ready, trial, markAutoBackup } = useStore();
  const busy = useRef(false);
  const failedFor = useRef<number | null>(null);
  const cfg = state.settings.driveBackup;
  const n = state.workouts.length;
  const due = !!cfg?.url && ready && !trial && !state.active && autoBackupDue(state.autoBackup?.at, state.autoBackup?.workouts, n);

  useEffect(() => {
    if (!due || !cfg || busy.current || failedFor.current === n) return;
    const run = async () => {
      busy.current = true;
      const res = await sendAutoBackup(cfg.url, cfg.secret, backupJson(state));
      busy.current = false;
      if (res.ok) failedFor.current = null;
      else failedFor.current = n;
      markAutoBackup(res.ok, n, res.ok ? undefined : res.error);
    };
    void run();
    // Quan torna la connexió, es reintenta
    const retry = () => {
      failedFor.current = null;
      void run();
    };
    if (typeof window !== 'undefined') window.addEventListener('online', retry, { once: true });
    return () => {
      if (typeof window !== 'undefined') window.removeEventListener('online', retry);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [due, n, cfg?.url]);
  return null;
}
