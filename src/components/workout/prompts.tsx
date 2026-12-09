import { Card, Label, Row, Txt, Button } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { Chips } from './inputs';

const RIR_OPTIONS = [
  { value: 0, label: '0' },
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4+' },
];

/** Pregunta ràpida després de cada sèrie: quantes repeticions més podies fer? */
export function RirPrompt({ title, target, accessory, onAnswer, onDismiss }: { title: string; target: string; accessory?: boolean; onAnswer: (rir: number) => void; onDismiss: () => void }) {
  const c = useColors();
  return (
    <Card style={{ borderColor: c.accent, borderWidth: 1 }}>
      <Label>Esforç de la sèrie</Label>
      <Txt style={{ fontWeight: '700' }}>{title}: quantes repeticions més podies fer amb bona tècnica?</Txt>
      <Txt muted style={{ fontSize: 13 }}>
        Objectiu {accessory ? 'en este accessori' : 'en este exercici'}: deixar-ne {target} en recambra (RIR {target}).
      </Txt>
      <Chips label="Repeticions en recambra" options={RIR_OPTIONS} value={null} onChange={onAnswer} />
      <Row>
        <Button small variant="ghost" title="Ara no" onPress={onDismiss} />
      </Row>
    </Card>
  );
}

export function PrBanner({ text, onClose }: { text: string; onClose: () => void }) {
  const c = useColors();
  return (
    <Card style={{ backgroundColor: c.successBg, borderColor: c.success, borderWidth: 1.5 }}>
      <Txt style={{ color: c.success, fontWeight: '800', fontSize: 16 }}>{text}</Txt>
      <Row>
        <Button small variant="ghost" title="Genial!" onPress={onClose} />
      </Row>
    </Card>
  );
}
