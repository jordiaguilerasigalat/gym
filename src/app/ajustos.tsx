// El pla es llegeix de fora de React (es pot canviar en qualsevol moment): sense memoització automàtica
'use no memo';

import { deleteAllProgressPhotos, photosSupported } from '@/logic/photos';
import { measureDayOf } from '@/logic/checkin';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, Pressable, Text, TextInput, View } from 'react-native';

import { Button, Card, H2, Label, Notice, Row, Screen, Stepper, Toggle, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { getDays } from '@/data/plan';
import { useBackup } from '@/components/backup';
import { SplitChooser } from '@/components/split-chooser';
import { DriveBackupSetup } from '@/components/drive-backup';
import { loadState } from '@/data/migrate';
import { useDayName, useStore } from '@/data/store';
import type { Alerts, Reminders } from '@/data/types';
import { beep, notificationPermission, notificationsSupported, requestNotifications, unlockAudio, vibrate } from '@/logic/alerts';
import { googleCalendarLinks, remindersIcs } from '@/logic/reminders';
import { confirm } from '@/logic/confirm';
import { localDateKey } from '@/logic/dates';
import { bodyCsv, copyText, pickTextFileWeb, saveTextFile, splitBackup, workoutsCsv, workoutsTsv } from '@/logic/export';
import { importPhotos, type PhotoBackup } from '@/logic/photos';
import { daysSinceBackup, isInstalled } from '@/logic/storage';
import { fmtSeconds } from '@/logic/format';
import { DEFAULT_CUSTOM_REST } from '@/logic/time';

const ALL_PLATES = [25, 20, 15, 10, 5, 2.5, 2, 1.25, 1, 0.5];

const WEEKDAYS = [
  { d: 1, label: 'Dl' },
  { d: 2, label: 'Dt' },
  { d: 3, label: 'Dc' },
  { d: 4, label: 'Dj' },
  { d: 5, label: 'Dv' },
  { d: 6, label: 'Ds' },
  { d: 0, label: 'Dg' },
];

export default function Ajustos() {
  const c = useColors();
  const { state, updateSettings, replaceState, resetBlock, resetAll, clearBody, storageProtected, startNextBlock, trial, startTrial } = useStore();
  const days = getDays();
  const backup = useBackup();
  const { settings } = state;
  const [msg, setMsg] = useState<string | null>(null);
  const today = localDateKey(new Date());

  const dayName = useDayName();
  const [perm, setPerm] = useState(notificationPermission());
  const toggle = (list: number[], d: number) => {
    const set = new Set(list);
    if (set.has(d)) set.delete(d);
    else set.add(d);
    return [...set].sort();
  };
  const toggleWeekday = (d: number) => updateSettings({ trainingWeekdays: toggle(settings.trainingWeekdays, d) });
  const setAlerts = (patch: Partial<Alerts>) => updateSettings({ alerts: { ...settings.alerts, ...patch } });
  const setRem = (patch: Partial<Reminders>) => updateSettings({ reminders: { ...settings.reminders, ...patch } });
  const r = settings.reminders;
  const namesText = getDays().map((d) => dayName(d.key)).join(' → ');

  const askNotify = async (on: boolean) => {
    if (on) {
      const ok = await requestNotifications();
      setPerm(notificationPermission());
      setAlerts({ notify: ok });
      if (!ok) setMsg('El navegador no ha donat permís per a les notificacions.');
    } else setAlerts({ notify: false });
  };

  const testAlert = () => {
    unlockAudio();
    if (settings.alerts.sound) beep(3, 990);
    if (settings.alerts.vibrate) vibrate([400, 200, 400]);
  };

  const exportBackup = async () => {
    if (await backup()) setMsg('Còpia feta. Guarda el fitxer en un lloc segur (Drive, correu…).');
  };
  const sinceBackup = daysSinceBackup(state.lastBackupAt);

  const importBackup = async () => {
    const text = await pickTextFileWeb();
    if (!text) return;
    let res: ReturnType<typeof loadState> = { error: 'invalid' };
    let photos: PhotoBackup[] = [];
    try {
      const parts = splitBackup(JSON.parse(text));
      photos = parts.photos;
      res = loadState(parts.data);
    } catch {}
    if (!('state' in res)) {
      setMsg(
        res.error === 'newer'
          ? 'Esta còpia és d’una versió més nova de l’app. Tanca i torna a obrir l’app perquè s’actualitze i torna-ho a provar.'
          : 'Este fitxer no és una còpia de seguretat de Gym.',
      );
      return;
    }
    const next = res.state;
    const n = next.workouts.length;
    confirm(
      'Restaurar còpia',
      `Se substituiran totes les dades actuals per les de la còpia (${n} entrenaments${photos.length ? ` i ${photos.length} fotos` : ''}).`,
      'Restaurar',
      () => {
        replaceState(next);
        setMsg(`Còpia restaurada: ${n} entrenaments.`);
        if (photos.length)
          importPhotos(photos)
            .then((k) => setMsg(`Còpia restaurada: ${n} entrenaments i ${k} fotos.`))
            .catch(() => setMsg(`Còpia restaurada: ${n} entrenaments. Les fotos no s’han pogut guardar en este navegador.`));
      },
    );
  };

  return (
    <Screen>
      <Card>
        <H2>🧪 Mode prova</H2>
        <Txt muted style={{ fontSize: 13 }}>
          Per a simular sense por: entrenar, canviar el material, provar sessions extra o el pla… Mentre dura no es guarda res, i en eixir les teues
          dades tornen exactament com estaven (també si tanques l’app).
        </Txt>
        {trial ? (
          <Notice tone="keep">Estàs en mode prova. Per a eixir, toca «Eixir de la prova» a la barra de baix.</Notice>
        ) : (
          <Button
            variant="secondary"
            title="Començar una prova"
            onPress={() => {
              startTrial();
              router.replace('/');
            }}
          />
        )}
      </Card>

      <Card>
        <H2>Llocs d’entrenament</H2>
        <Txt muted style={{ fontSize: 13 }}>
          {state.places.map((p) => `${p.emoji} ${p.name}`).join(' · ')}. Marca el material de cada lloc (casa, gimnàs nou…) i l’app adapta els exercicis.
        </Txt>
        <Button variant="secondary" title="Llocs i material" onPress={() => router.push('/llocs')} />
      </Card>

      <Card>
        <H2>Noms dels dies</H2>
        <Txt muted style={{ fontSize: 13 }}>
          Posa-li a cada entrenament el nom que vulgues. Els exercicis no canvien (es canvien en Pla → Editar).
        </Txt>
        {getDays().map((d) => (
          <Row key={d.key}>
            <Text style={{ color: c.accent, fontWeight: '800', fontSize: 18, width: 22 }}>{d.key}</Text>
            <TextInput
              accessibilityLabel={`Nom del dia ${d.key}`}
              value={settings.dayNames[d.key] ?? ''}
              onChangeText={(t) => updateSettings({ dayNames: { ...settings.dayNames, [d.key]: t } })}
              placeholder={d.name}
              placeholderTextColor={c.textSecondary}
              maxLength={28}
              style={{ flex: 1, height: 44, borderRadius: 10, paddingHorizontal: 12, fontSize: 16, color: c.text, backgroundColor: c.input }}
            />
          </Row>
        ))}
      </Card>

      <Card>
        <H2>Quins dies vas al gimnàs?</H2>
        <Txt muted style={{ fontSize: 13 }}>
          Marca els dies que sols anar. Si un dia canvies (per exemple dijous en lloc de divendres), no passa res: l’app sempre et
          proposa el següent de la rotació {days.map((d) => d.key).join(' → ')}.
        </Txt>
        <WeekdayPicker value={settings.trainingWeekdays} onToggle={toggleWeekday} />
        <Txt muted style={{ fontSize: 13 }}>
          Objectiu: {settings.trainingWeekdays.length || 1} {settings.trainingWeekdays.length === 1 ? 'entrenament' : 'entrenaments'} per
          setmana (és el que compta per a la ratxa).
        </Txt>
        <SplitChooser />
      </Card>

      <Card>
        <H2>Avisos del descans</H2>
        <Txt muted style={{ fontSize: 13 }}>Quan s’acaba el temps de descans entre sèries.</Txt>
        <Row style={{ flexWrap: 'wrap' }}>
          <Toggle label="So" value={settings.alerts.sound} onChange={(v) => setAlerts({ sound: v })} />
          <Toggle label="Vibració" value={settings.alerts.vibrate} onChange={(v) => setAlerts({ vibrate: v })} />
          <Toggle label="Avís 10 s abans" value={settings.alerts.warn10} onChange={(v) => setAlerts({ warn10: v })} />
          {notificationsSupported() && (
            <Toggle label="Notificació" value={settings.alerts.notify && perm === 'granted'} onChange={askNotify} />
          )}
        </Row>
        <Txt muted style={{ fontSize: 12 }}>
          La notificació salta si estàs en una altra app. La vibració no funciona en iPhone (Safari no ho permet).
        </Txt>
        <Button small variant="secondary" title="Provar l’avís" onPress={testAlert} />
      </Card>

      <Card>
        <H2>Aparença</H2>
        <Row style={{ flexWrap: 'wrap' }}>
          {(
            [
              ['auto', 'Com el mòbil'],
              ['light', 'Clara'],
              ['dark', 'Fosca'],
            ] as const
          ).map(([v, l]) => (
            <Toggle key={v} label={l} value={settings.theme === v} onChange={() => updateSettings({ theme: v })} />
          ))}
        </Row>
        <Toggle label="Lletra i botons grans en l’entrenament" value={settings.bigText} onChange={(v) => updateSettings({ bigText: v })} />
        <Toggle label="Inici simplificat (només el que toca hui)" value={settings.simpleHome !== false} onChange={(v) => updateSettings({ simpleHome: v })} />
      </Card>

      <Card>
        <H2>Durant l’entrenament</H2>
        <Row style={{ flexWrap: 'wrap' }}>
          <Toggle label="Preguntar l’esforç (RIR)" value={settings.askRir} onChange={(v) => updateSettings({ askRir: v })} />
          {settings.askRir && (
            <Toggle label="Només a l’última sèrie" value={settings.rirLast !== false} onChange={(v) => updateSettings({ rirLast: v })} />
          )}
          <Toggle label="Sèries d’escalfament calculades" value={settings.warmupSets} onChange={(v) => updateSettings({ warmupSets: v })} />
        </Row>
        <Txt muted style={{ fontSize: 13 }}>
          L’esforç ajuda a decidir quan pujar pes: es pregunta a l’última sèrie de cada exercici, i si no arribes al mínim de reps s’apunta sol. Les sèries d’escalfament (50 %, 70 % i 85 % del pes) s’afigen soles als exercicis principals i no
          compten per als rècords.
        </Txt>
        <Toggle label="🚴 Cardio opcional (el·líptica o bici)" value={!!settings.cardio} onChange={(v) => updateSettings({ cardio: v })} />
        <Txt muted style={{ fontSize: 13 }}>
          Et proposa 5 min suaus abans d’escalfar, 10–15 min després dels dies sense cames i 20–30 min els dies de descans. Sempre opcional, i
          mai molt abans de les peses perquè no et lleve força.
        </Txt>
        <Toggle label="🦵 Genoll delicat (menisc)" value={!!settings.kneeCare} onChange={(v) => updateSettings({ kneeCare: v })} />
        <Txt muted style={{ fontSize: 13 }}>
          Canvia les gambades per pujades al banc, et recorda el recorregut als exercicis de quàdriceps i, després dels dies de cames, et pregunta com
          ha anat el genoll. Si ha molestat, la pròxima vegada et proposa un 10 % menys de pes.
        </Txt>
        <Label>Descansos</Label>
        <Row style={{ flexWrap: 'wrap' }}>
          {(
            [
              ['curt', 'Més curts'],
              ['normal', 'Els del pla'],
              ['llarg', 'Més llargs'],
              ['propi', 'A la meua manera'],
            ] as const
          ).map(([v, l]) => (
            <Toggle key={v} label={l} value={(settings.restScale ?? 'normal') === v} onChange={() => updateSettings({ restScale: v })} />
          ))}
        </Row>
        {settings.restScale === 'propi' && (
          <View style={{ gap: 6 }}>
            <Stepper
              label="Exercicis principals"
              value={settings.restMain ?? DEFAULT_CUSTOM_REST.main}
              min={30}
              max={300}
              step={15}
              format={fmtSeconds}
              onChange={(v) => updateSettings({ restMain: v })}
            />
            <Stepper
              label="Accessoris (braços, abdomen...)"
              value={settings.restAcc ?? DEFAULT_CUSTOM_REST.acc}
              min={30}
              max={300}
              step={15}
              format={fmtSeconds}
              onChange={(v) => updateSettings({ restAcc: v })}
            />
            <Txt muted style={{ fontSize: 13 }}>
              Aquests temps valen per a tots els exercicis. Si prefereixes que cada exercici tinga el seu (es canvia en «Editar el pla»), tria «Els del pla».
            </Txt>
          </View>
        )}
        <Toggle label="Descans intel·ligent" value={settings.smartRest ?? true} onChange={(v) => updateSettings({ smartRest: v })} />
        <Txt muted style={{ fontSize: 13 }}>
          Amb «Els del pla», cada exercici té el seu descans: 2–3 min en els grans (esquat, banca, rem…) i 60–90 s en els aïllats.
          Durant el descans també pots sumar o llevar 15 s amb els botons del cronòmetre. Amb el descans intel·ligent,
          si una sèrie t’ha costat molt (RIR 0–1) se’n sumen 30 s, i si un accessori t’ha resultat fàcil (RIR 3+) se’n lleven 15.
        </Txt>
        <Label>Barra i discos del teu gimnàs</Label>
        <Row style={{ flexWrap: 'wrap' }}>
          {[20, 15, 10].map((b) => (
            <Toggle
              key={b}
              label={`Barra de ${b} kg`}
              value={settings.plates.bar === b}
              onChange={() => updateSettings({ plates: { ...settings.plates, bar: b } })}
            />
          ))}
        </Row>
        <Row style={{ flexWrap: 'wrap' }}>
          {ALL_PLATES.map((p) => (
            <Toggle
              key={p}
              label={`${String(p).replace('.', ',')}`}
              value={settings.plates.plates.includes(p)}
              onChange={(v) =>
                updateSettings({
                  plates: {
                    ...settings.plates,
                    plates: v ? [...settings.plates.plates, p].sort((a, b) => b - a) : settings.plates.plates.filter((x) => x !== p),
                  },
                })
              }
            />
          ))}
        </Row>
        <Txt muted style={{ fontSize: 13 }}>Discos que hi ha (kg). S’usen per a dir-te quins posar a cada costat.</Txt>
      </Card>

      <Card>
        <H2>Recordatoris</H2>
        <Txt muted style={{ fontSize: 13 }}>
          Els recordatoris es posen en el calendari del mòbil, així t’avisen encara que l’app estiga tancada. Tria quan vols
          que t’arriben i després afig-los al calendari.
        </Txt>

        <Toggle label="Recordatori d’entrenament" value={r.training} onChange={(v) => setRem({ training: v })} />
        {r.training && (
          <View style={{ gap: 6, paddingLeft: 4 }}>
            <Row>
              <Txt style={{ flex: 1 }}>Hora del gimnàs</Txt>
              <TimeInput value={r.trainingTime} onChange={(t) => setRem({ trainingTime: t })} />
            </Row>
            <Txt muted style={{ fontSize: 13 }}>Avisa’m abans:</Txt>
            <Row style={{ flexWrap: 'wrap' }}>
              {[0, 15, 30, 60, 120].map((m) => (
                <Toggle key={m} label={m === 0 ? 'A l’hora' : m < 60 ? `${m} min` : `${m / 60} h`} value={r.minutesBefore === m} onChange={() => setRem({ minutesBefore: m })} />
              ))}
            </Row>
            <Txt muted style={{ fontSize: 12 }}>Els dies són els que has marcat dalt.</Txt>
          </View>
        )}

        <Toggle label="Recordatori per a pesar-te" value={r.weigh} onChange={(v) => setRem({ weigh: v })} />
        {r.weigh && (
          <View style={{ gap: 6, paddingLeft: 4 }}>
            <Row>
              <Txt style={{ flex: 1 }}>Hora</Txt>
              <TimeInput value={r.weighTime} onChange={(t) => setRem({ weighTime: t })} />
            </Row>
            <WeekdayPicker value={r.weighWeekdays} onToggle={(d) => setRem({ weighWeekdays: toggle(r.weighWeekdays, d) })} />
          </View>
        )}

        <Label>Dia de les mesures (pes, cintura, pit i foto)</Label>
        <Row style={{ flexWrap: 'wrap' }}>
          {WEEKDAYS.map((w) => (
            <Toggle key={w.d} label={w.label} value={measureDayOf(settings) === w.d} onChange={() => updateSettings({ measureDay: w.d })} />
          ))}
          <Toggle label="Cap" value={measureDayOf(settings) == null} onChange={() => updateSettings({ measureDay: null })} />
        </Row>
        <Txt muted style={{ fontSize: 13 }}>
          Eixe dia, l’inici et recorda pesar-te, mesurar la cintura i fer-te la foto. Si se t’oblida, t’ho torna a dir l’endemà.
        </Txt>
        <Toggle
          label={measureDayOf(settings) == null ? 'Recordatori de la cintura (dies 1, 15 i 29)' : 'Recordatori de les mesures en el calendari'}
          value={r.waist}
          onChange={(v) => setRem({ waist: v })}
        />

        <Button title="Afegir al calendari (iPhone i altres)" onPress={() => saveTextFile('gym-recordatoris.ics', remindersIcs(state, namesText), 'text/calendar')} />
        <Label>O bé, en Google Calendar (Android)</Label>
        {googleCalendarLinks(state, namesText).map((l) => (
          <Button key={l.url} small variant="secondary" title={`+ ${l.label}`} onPress={() => Linking.openURL(l.url)} />
        ))}
        <Txt muted style={{ fontSize: 12 }}>
          Si canvies hores o dies, esborra els recordatoris antics del calendari i torna’ls a afegir.
        </Txt>
      </Card>

      <Card>
        <H2>Les teues dades</H2>
        <Txt muted style={{ fontSize: 13 }}>
          Tot es guarda només en este mòbil{Platform.OS === 'web' ? ' (en el navegador)' : ''}. Fes de tant en tant una còpia de seguretat
          per si canvies de mòbil o esborres les dades del navegador. La còpia inclou les fotos.
        </Txt>
        <Txt style={{ fontSize: 13 }}>
          Última còpia:{' '}
          {sinceBackup == null ? 'mai' : sinceBackup === 0 ? 'hui' : sinceBackup === 1 ? 'ahir' : `fa ${sinceBackup} dies`}
        </Txt>
        {Platform.OS === 'web' && (
          <Txt style={{ fontSize: 13 }}>
            Protecció de les dades:{' '}
            {storageProtected ? '✓ el navegador no les esborrarà' : storageProtected === false ? '⚠ no protegides' : 'no se sap'}
            {!isInstalled() ? '. Instal·la l’app a la pantalla d’inici (menú del navegador → «Afegir a la pantalla d’inici») perquè estiguen més segures.' : ''}
          </Txt>
        )}
        <Button title="Fer còpia de seguretat" onPress={exportBackup} />
        {Platform.OS === 'web' && !trial && <Button title="Restaurar una còpia" variant="secondary" onPress={importBackup} />}
        {!trial && <DriveBackupSetup />}
        <Label>Exportar a full de càlcul (CSV)</Label>
        <Row>
          <Button
            small
            style={{ flex: 1 }}
            variant="secondary"
            title="Entrenaments"
            onPress={() => saveTextFile(`gym-entrenaments-${today}.csv`, workoutsCsv(state), 'text/csv')}
          />
          <Button
            small
            style={{ flex: 1 }}
            variant="secondary"
            title="Cos i hàbits"
            onPress={() => saveTextFile(`gym-cos-${today}.csv`, bodyCsv(state), 'text/csv')}
          />
        </Row>
        {Platform.OS === 'web' && (
          <Button
            small
            variant="secondary"
            title="Copiar entrenaments per a Google Sheets"
            onPress={async () =>
              setMsg(
                (await copyText(workoutsTsv(state)))
                  ? 'Copiat! Obri un full nou de Google Sheets i enganxa’l en la cel·la A1.'
                  : 'No s’ha pogut copiar. Usa el botó CSV i importa el fitxer en Sheets.',
              )
            }
          />
        )}
        {msg && <Notice tone="keep">{msg}</Notice>}
      </Card>

      <Card>
        <H2>Bloc d’entrenament</H2>
        <Txt muted style={{ fontSize: 13 }}>
          {state.startDate ? `El bloc actual va començar el ${state.startDate.split('-').reverse().join('/')}.` : 'Encara no has començat el bloc.'}{' '}
          Cada bloc dura 5–7 setmanes i acaba amb una de descàrrega. En acabar-lo, passa al següent: s’alternen blocs de volum i de força.
        </Txt>
        <Txt style={{ fontSize: 13 }}>Ara estàs en el bloc {state.block}.</Txt>
        <Button
          title={`Passar al bloc ${state.block + 1}`}
          onPress={() =>
            confirm(
              `Bloc ${state.block + 1}`,
              'La setmana 1 començarà hui i el pla s’ajustarà (volum o força). L’historial es manté.',
              'Començar',
              startNextBlock,
            )
          }
        />
        <Button
          variant="secondary"
          title="Tornar a la setmana 1 del mateix bloc"
          onPress={() => confirm('Reiniciar setmanes', 'La setmana 1 començarà hui, amb el mateix pla. L’historial es manté.', 'Reiniciar', resetBlock)}
        />
      </Card>
      <Card>
        <H2>Començar de zero</H2>
        <Txt muted style={{ fontSize: 13 }}>
          Esborra els entrenaments, el pes i les mesures, les fotos de progrés, les activitats i els objectius, i el bloc 1 comença hui. Es queden el
          pla, els llocs, els exercicis propis i els ajustos. Si vols guardar el que tens, fes abans una còpia de seguretat.
        </Txt>
        <Button
          variant="secondary"
          title="🗑️ Esborrar l’historial i començar hui"
          onPress={() =>
            confirm(
              'Començar de zero',
              'S’esborraran tots els entrenaments, el pes, les mesures, les fotos de progrés i les activitats. No es pot desfer. Segur?',
              'Esborrar-ho tot',
              () => {
                resetAll();
                if (photosSupported()) deleteAllProgressPhotos().catch(() => {});
                router.replace('/');
              },
            )
          }
        />
      </Card>
      <Card>
        <H2>Esborrar el pes i les mesures</H2>
        <Txt muted style={{ fontSize: 13 }}>
          Esborra tot el pes, la cintura, el pit, les altres mesures i els hàbits apuntats. Els entrenaments, les fotos i el pla es queden. Si
          només vols esborrar un dia, fes-ho des del registre de Cos.
        </Txt>
        <Button
          variant="secondary"
          title="🗑️ Esborrar el pes i les mesures"
          onPress={() => confirm('Esborrar el pes i les mesures', 'S’esborraran tots els pesos, mesures i hàbits apuntats. No es pot desfer. Segur?', 'Esborrar', clearBody)}
        />
      </Card>
      <Card>
        <H2>Si l’app va malament</H2>
        <Txt muted style={{ fontSize: 13 }}>
          Torna a descarregar l’app des de zero. No esborra res teu: entrenaments, pes, fotos i ajustos es queden com estan.
        </Txt>
        <Button
          variant="secondary"
          title="Reparar l’app"
          onPress={() =>
            confirm('Reparar l’app', 'Es tornarà a descarregar l’app. Les teues dades no es toquen.', 'Reparar', () => {
              const repair = (globalThis as { __gymRepair?: () => void }).__gymRepair;
              if (repair) repair();
              else (globalThis as { location?: { reload: () => void } }).location?.reload();
            })
          }
        />
      </Card>
      <View style={{ height: 8 }} />
    </Screen>
  );
}

function WeekdayPicker({ value, onToggle }: { value: number[]; onToggle: (d: number) => void }) {
  const c = useColors();
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      {WEEKDAYS.map(({ d, label }) => {
        const on = value.includes(d);
        return (
          <Pressable
            key={d}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            onPress={() => onToggle(d)}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? c.accent : c.input,
            }}>
            <Text style={{ color: on ? c.accentText : c.text, fontWeight: '700' }}>{label}</Text>
          </Pressable>
        );
      })}
    </Row>
  );
}

/** Hora en format HH:MM, amb botons de ±15 min. */
function TimeInput({ value, onChange }: { value: string; onChange: (t: string) => void }) {
  const c = useColors();
  const shift = (mins: number) => {
    const [h, m] = value.split(':').map(Number);
    const t = (((h * 60 + m + mins) % 1440) + 1440) % 1440;
    onChange(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
  };
  return (
    <Row>
      <Button small variant="secondary" title="−" onPress={() => shift(-15)} />
      <Text style={{ color: c.text, fontSize: 20, fontWeight: '800', minWidth: 64, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
        {value}
      </Text>
      <Button small variant="secondary" title="+" onPress={() => shift(15)} />
    </Row>
  );
}
