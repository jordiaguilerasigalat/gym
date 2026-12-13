import { useState } from 'react';
import { Linking, TextInput, View } from 'react-native';

import { Button, Label, Notice, Row, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { useStore } from '@/data/store';
import { appsScriptCode, DRIVE_FOLDER, isScriptUrl, KEEP_WEEKS, newSecret, sendAutoBackup, type AutoBackupResult } from '@/logic/autobackup';
import { backupJson, copyText } from '@/logic/export';
import { confirm } from '@/logic/confirm';
import { daysSinceBackup } from '@/logic/storage';

const ERRORS: Record<Exclude<AutoBackupResult, { ok: true }>['error'] | 'error', string> = {
  secret: 'El codi secret no coincideix. Torna a copiar el codi, enganxa’l en el script i fes una implementació nova.',
  xarxa: 'No s’ha pogut connectar (sense cobertura?). Es tornarà a provar sola.',
  resposta: 'El script no ha contestat bé. Comprova que està implementat com a «Aplicació web» amb accés «Qualsevol».',
  error: 'No s’ha pogut fer la còpia.',
};

const when = (d: number | null) => (d == null ? 'mai' : d === 0 ? 'hui' : d === 1 ? 'ahir' : `fa ${d} dies`);

/** Ajustos: còpia automàtica a Google Drive per mitjà d'un script de Google del mateix usuari. */
export function DriveBackupSetup() {
  const c = useColors();
  const { state, updateSettings, markAutoBackup } = useStore();
  const cfg = state.settings.driveBackup;
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [msg, setMsg] = useState<{ tone: 'up' | 'warn' | 'keep'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const active = !!cfg?.url;

  const start = () => {
    if (!cfg?.secret) updateSettings({ driveBackup: { url: '', secret: newSecret() } });
    setOpen(true);
    setMsg(null);
  };

  const test = async (target: string, secret: string) => {
    setBusy(true);
    setMsg({ tone: 'keep', text: 'Enviant una còpia de prova…' });
    const res = await sendAutoBackup(target, secret, backupJson(state));
    setBusy(false);
    markAutoBackup(res.ok, state.workouts.length, res.ok ? undefined : res.error);
    setMsg(res.ok ? { tone: 'up', text: `✓ Fet! Mira la carpeta «${DRIVE_FOLDER}» del teu Drive.` } : { tone: 'warn', text: ERRORS[res.error] });
    return res.ok;
  };

  if (active) {
    const lastOk = state.autoBackup?.at ? daysSinceBackup(state.autoBackup.at) : null;
    const err = state.autoBackup?.error;
    return (
      <View style={{ gap: 8 }}>
        <Label>Còpia automàtica a Google Drive</Label>
        <Txt style={{ fontSize: 13 }}>
          ✓ Activada. Després de cada entrenament es guarda sola en «{DRIVE_FOLDER}» (un fitxer per setmana, les últimes {KEEP_WEEKS}). Última:{' '}
          {when(lastOk)}.
        </Txt>
        {err && <Notice tone="warn">{ERRORS[err as keyof typeof ERRORS] ?? ERRORS.error}</Notice>}
        <Txt muted style={{ fontSize: 12 }}>
          No inclou les fotos (ocupen molt): per a elles, fes de tant en tant la còpia normal. Per a recuperar les dades, descarrega el fitxer del
          Drive i usa «Restaurar una còpia».
        </Txt>
        <Row>
          <Button small style={{ flex: 1 }} variant="secondary" title={busy ? 'Enviant…' : 'Fer-ne una ara'} disabled={busy} onPress={() => test(cfg.url, cfg.secret)} />
          <Button
            small
            style={{ flex: 1 }}
            variant="ghost"
            title="Desactivar"
            onPress={() =>
              confirm('Desactivar la còpia automàtica', 'Les còpies que ja hi ha en el Drive no s’esborren.', 'Desactivar', () => {
                updateSettings({ driveBackup: null });
                setOpen(false);
                setMsg(null);
              })
            }
          />
        </Row>
        {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      </View>
    );
  }

  if (!open)
    return (
      <View style={{ gap: 6 }}>
        <Label>Còpia automàtica a Google Drive</Label>
        <Txt muted style={{ fontSize: 13 }}>
          Configura-ho una vegada (uns 5 minuts) i, després de cada entrenament, l’app guardarà la còpia sola en el teu Drive.
        </Txt>
        <Button variant="secondary" title="☁️ Configurar la còpia automàtica" onPress={start} />
      </View>
    );

  const secret = cfg?.secret ?? '';
  return (
    <View style={{ gap: 8 }}>
      <Label>Còpia automàtica a Google Drive</Label>
      <Txt style={{ fontSize: 14, fontWeight: '700' }}>1. Crea el script</Txt>
      <Txt muted style={{ fontSize: 13 }}>Obri Google Apps Script amb el teu compte de Google. Es crea un projecte nou.</Txt>
      <Button small variant="secondary" title="Obrir script.google.com" onPress={() => Linking.openURL('https://script.google.com/home/projects/create')} />
      <Txt style={{ fontSize: 14, fontWeight: '700' }}>2. Enganxa el codi</Txt>
      <Txt muted style={{ fontSize: 13 }}>Esborra el que hi ha en l’editor, enganxa este codi i guarda (icona del disquet).</Txt>
      <Button
        small
        variant="secondary"
        title="📋 Copiar el codi"
        onPress={async () =>
          setMsg((await copyText(appsScriptCode(secret))) ? { tone: 'up', text: 'Codi copiat. Ara enganxa’l en el script.' } : { tone: 'warn', text: 'No s’ha pogut copiar.' })
        }
      />
      <Txt style={{ fontSize: 14, fontWeight: '700' }}>3. Publica’l</Txt>
      <Txt muted style={{ fontSize: 13 }}>
        Prem «Implementar» → «Nova implementació» → engraneta → «Aplicació web». Executa com a: «Jo». Qui hi té accés: «Qualsevol». Prem
        «Implementar» i dona permís per al Drive (si diu «aplicació no verificada»: «Configuració avançada» → «Ves a …»; és el teu propi script).
      </Txt>
      <Txt style={{ fontSize: 14, fontWeight: '700' }}>4. Enganxa ací l’adreça</Txt>
      <Txt muted style={{ fontSize: 13 }}>Copia l’«URL de l’aplicació web» (acaba en /exec).</Txt>
      <TextInput
        accessibilityLabel="Adreça del script"
        value={url}
        onChangeText={setUrl}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="https://script.google.com/macros/s/…/exec"
        placeholderTextColor={c.textSecondary}
        style={{ height: 44, borderRadius: 10, paddingHorizontal: 12, fontSize: 14, color: c.text, backgroundColor: c.input }}
      />
      <Row>
        <Button
          small
          style={{ flex: 1 }}
          title={busy ? 'Provant…' : 'Provar i activar'}
          disabled={busy || !url.trim()}
          onPress={async () => {
            if (!isScriptUrl(url)) {
              setMsg({ tone: 'warn', text: 'Això no sembla l’adreça d’un script de Google (comença per https://script.google.com/).' });
              return;
            }
            if (await test(url, secret)) updateSettings({ driveBackup: { url: url.trim(), secret } });
          }}
        />
        <Button small style={{ flex: 1 }} variant="ghost" title="Ara no" onPress={() => setOpen(false)} />
      </Row>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
    </View>
  );
}
