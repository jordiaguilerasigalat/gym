// Guia de flexions: quina part treballa més cada variant, amb un dibuix del tors i la foto de l'exercici.
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { ExerciseThumb } from '@/components/exercise-image';
import { Card, H2, Txt } from '@/components/ui';
import { Spacing, useColors } from '@/constants/theme';

type Focus = { upper: number; lower: number; delt: number; tri: number };

/** Tors vist de davant: pit alt i baix, espatla davantera i tríceps pintats segons la intensitat (0–1). */
export function ChestFocus({ focus, size = 74 }: { focus: Focus; size?: number }) {
  const c = useColors();
  const p = (v: number) => ({ fill: v > 0 ? c.accent : c.border, fillOpacity: v > 0 ? 0.25 + 0.75 * v : 0.35 });
  const n = { fill: c.border, fillOpacity: 0.35 };
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={11} r={9} {...n} />
      <Rect x={45} y={19} width={10} height={6} {...n} />
      {/* Tronc */}
      <Path d="M28 27 Q50 22 72 27 L68 92 Q50 96 32 92 Z" {...n} />
      {/* Espatla davantera */}
      <Ellipse cx={24} cy={33} rx={8} ry={9} {...p(focus.delt)} />
      <Ellipse cx={76} cy={33} rx={8} ry={9} {...p(focus.delt)} />
      {/* Braços (tríceps per darrere, es pinta el braç) */}
      <Rect x={12} y={40} width={9} height={30} rx={4} {...p(focus.tri)} />
      <Rect x={79} y={40} width={9} height={30} rx={4} {...p(focus.tri)} />
      {/* Pit: part alta (clavicular) i baixa (esternal) */}
      <Path d="M32 31 Q41 28 49 31 L49 39 Q40 39 31 40 Z" {...p(focus.upper)} />
      <Path d="M51 31 Q59 28 68 31 L69 40 Q60 39 51 39 Z" {...p(focus.upper)} />
      <Path d="M31 41 Q40 40 49 40 L49 55 Q38 57 32 51 Z" {...p(focus.lower)} />
      <Path d="M51 40 Q60 40 69 41 L68 51 Q62 57 51 55 Z" {...p(focus.lower)} />
    </Svg>
  );
}

const VARIANTS: { id: string; name: string; load: string; text: string; focus: Focus }[] = [
  {
    id: 'lib-flexions-inclinades',
    name: 'Inclinades · mans en un banc',
    load: '≈ 40–55 % del teu pes',
    text: 'Les més fàcils. Més èmfasi en la part baixa del pit. Per a començar, per a fer més repeticions o per a acabar quan ja no te’n surten de normals.',
    focus: { upper: 0.3, lower: 1, delt: 0.3, tri: 0.5 },
  },
  {
    id: 'lib-flexions',
    name: 'Normals',
    load: '≈ 64 % del teu pes',
    text: 'Pit sencer, tríceps i espatla. La base: domina-les abans de passar a les altres.',
    focus: { upper: 0.6, lower: 0.8, delt: 0.5, tri: 0.6 },
  },
  {
    id: 'lib-flexions-declinades',
    name: 'Declinades · peus en un banc',
    load: '≈ 70–74 % del teu pes',
    text: 'Les més difícils. Més èmfasi en la part alta del pit i l’espatla davantera. Per a quan fas 15 normals amb facilitat.',
    focus: { upper: 1, lower: 0.4, delt: 0.8, tri: 0.6 },
  },
  {
    id: 'lib-flexions-diamant',
    name: 'Diamant · mans juntes',
    load: '≈ 64 % del teu pes',
    text: 'Més tríceps (i també pit). Colzes arrimats al cos. Si et molesta el canell, separa una mica les mans.',
    focus: { upper: 0.5, lower: 0.6, delt: 0.4, tri: 1 },
  },
];

/** Targeta amb totes les variants: dibuix del que treballa, foto, dificultat i quan usar-la. */
export function PushupGuide({ current }: { current?: string }) {
  const c = useColors();
  return (
    <Card>
      <H2>Quina part treballes amb cada flexió</H2>
      <Txt muted style={{ fontSize: 13 }}>Com més fosc el color, més treballa eixa zona. Toca una variant per a veure com es fa.</Txt>
      {VARIANTS.map((v) => (
        <Pressable
          key={v.id}
          accessibilityRole="button"
          accessibilityLabel={`Veure ${v.name}`}
          onPress={() => v.id !== current && router.push({ pathname: '/exercicis/[id]', params: { id: v.id } })}
          style={({ pressed }) => ({
            flexDirection: 'row',
            gap: Spacing.sm,
            alignItems: 'center',
            padding: 6,
            borderRadius: 12,
            backgroundColor: v.id === current ? c.input : 'transparent',
            opacity: pressed ? 0.6 : 1,
          })}>
          <View style={{ alignItems: 'center', gap: 4 }}>
            <ChestFocus focus={v.focus} />
            <ExerciseThumb id={v.id} size={56} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt style={{ fontWeight: '700' }}>{`${v.name}${v.id === current ? ' (esta)' : ''}`}</Txt>
            <Txt muted style={{ fontSize: 12 }}>{v.load}</Txt>
            <Txt style={{ fontSize: 13 }}>{v.text}</Txt>
          </View>
        </Pressable>
      ))}
      <Txt muted style={{ fontSize: 12 }}>
        Mans molt obertes: no fan treballar més el pit (els estudis hi troben igual o menys activitat) i carreguen més l’espatla, millor l’amplada
        normal. Els canvis entre parts del pit són moderats; el que més canvia d’una variant a l’altra és la dificultat. Fonts: Ebben i col.
        (càrrega segons la posició), Marcolin i col. 2015 i Cogley i col. 2005 (amplada de les mans).
      </Txt>
    </Card>
  );
}

export const isPushup = (id: string) => id === 'lib-flexions' || id.startsWith('lib-flexions-') && id !== 'lib-flexions-pica';
