import { Button, Card, H2, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { CHANGELOG } from '@/data/changelog';
import { useStore } from '@/data/store';

/** Targeta de novetats a l'inici després d'una actualització (una instal·lació nova no la veu). */
export function WhatsNew() {
  const c = useColors();
  const { state, markReleaseSeen } = useStore();
  const latest = CHANGELOG[0];
  if (!latest || state.seenRelease === latest.id) return null;
  return (
    <Card style={{ borderColor: c.accent, borderWidth: 1.5 }}>
      <H2>✨ App actualitzada · {latest.title}</H2>
      {latest.items.map((t) => (
        <Txt key={t} style={{ fontSize: 14 }}>
          • {t}
        </Txt>
      ))}
      <Button small title="Entesos" onPress={() => markReleaseSeen(latest.id)} />
    </Card>
  );
}
