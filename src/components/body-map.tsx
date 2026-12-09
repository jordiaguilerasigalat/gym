import { Text, View } from 'react-native';
import Svg, { Circle, Ellipse, Rect } from 'react-native-svg';

import { useColors } from '@/constants/theme';
import type { Muscle } from '@/data/plan';

type Levels = Partial<Record<Muscle, number>>;

/** Dibuix del cos (davant i darrere) amb els músculs pintats segons la intensitat (0–1). */
export function BodyMap({ levels, height = 200, legend }: { levels: Levels; height?: number; legend?: string }) {
  const c = useColors();
  const fill = (m: Muscle | null) => {
    const v = m ? (levels[m] ?? 0) : 0;
    return v > 0 ? c.accent : c.border;
  };
  const op = (m: Muscle | null) => {
    const v = m ? (levels[m] ?? 0) : 0;
    return v > 0 ? 0.3 + 0.7 * Math.min(1, v) : 0.55;
  };
  const P = (m: Muscle | null) => ({ fill: fill(m), fillOpacity: op(m) });
  const neutral = { fill: c.border, fillOpacity: 0.35 };
  const width = height / 2;

  const figure = (back?: boolean) => (
    <Svg width={width} height={height} viewBox="0 0 100 200">
      <Circle cx={50} cy={15} r={10} {...neutral} />
      <Rect x={45} y={25} width={10} height={7} {...neutral} />
      {/* Espatles */}
      <Circle cx={29} cy={40} r={8} {...P('Espatles')} />
      <Circle cx={71} cy={40} r={8} {...P('Espatles')} />
      {back ? (
        <>
          {/* Esquena (trapezi i dorsals) */}
          <Rect x={36} y={33} width={28} height={46} rx={8} {...P('Esquena')} />
          <Rect x={41} y={80} width={18} height={14} rx={4} {...neutral} />
          {/* Tríceps */}
          <Rect x={17} y={47} width={10} height={26} rx={5} {...P('Tríceps')} />
          <Rect x={73} y={47} width={10} height={26} rx={5} {...P('Tríceps')} />
          {/* Glutis i isquiotibials */}
          <Rect x={33} y={96} width={34} height={22} rx={9} {...P('Isquiotibials i glutis')} />
          <Rect x={33} y={120} width={16} height={34} rx={7} {...P('Isquiotibials i glutis')} />
          <Rect x={51} y={120} width={16} height={34} rx={7} {...P('Isquiotibials i glutis')} />
          {/* Bessons */}
          <Ellipse cx={41} cy={170} rx={7} ry={15} {...P('Bessons')} />
          <Ellipse cx={59} cy={170} rx={7} ry={15} {...P('Bessons')} />
        </>
      ) : (
        <>
          {/* Pit */}
          <Rect x={35} y={35} width={14} height={18} rx={5} {...P('Pit')} />
          <Rect x={51} y={35} width={14} height={18} rx={5} {...P('Pit')} />
          {/* Abdomen */}
          <Rect x={39} y={55} width={22} height={38} rx={6} {...P('Abdomen')} />
          {/* Bíceps */}
          <Rect x={17} y={47} width={10} height={26} rx={5} {...P('Bíceps')} />
          <Rect x={73} y={47} width={10} height={26} rx={5} {...P('Bíceps')} />
          <Rect x={33} y={95} width={34} height={8} rx={4} {...neutral} />
          {/* Quàdriceps */}
          <Rect x={33} y={104} width={16} height={50} rx={7} {...P('Quàdriceps')} />
          <Rect x={51} y={104} width={16} height={50} rx={7} {...P('Quàdriceps')} />
          <Rect x={35} y={157} width={12} height={34} rx={5} {...neutral} />
          <Rect x={53} y={157} width={12} height={34} rx={5} {...neutral} />
        </>
      )}
      {/* Avantbraços */}
      <Rect x={14} y={76} width={10} height={26} rx={5} {...neutral} />
      <Rect x={76} y={76} width={10} height={26} rx={5} {...neutral} />
    </Svg>
  );

  return (
    <View style={{ alignItems: 'center', gap: 4 }} accessibilityRole="image" accessibilityLabel={legend ?? 'Mapa dels músculs'}>
      <View style={{ flexDirection: 'row', gap: 24 }}>
        <View style={{ alignItems: 'center' }}>
          {figure()}
          <Text style={{ color: c.textSecondary, fontSize: 12 }}>Davant</Text>
        </View>
        <View style={{ alignItems: 'center' }}>
          {figure(true)}
          <Text style={{ color: c.textSecondary, fontSize: 12 }}>Darrere</Text>
        </View>
      </View>
      {legend && <Text style={{ color: c.textSecondary, fontSize: 12, textAlign: 'center' }}>{legend}</Text>}
    </View>
  );
}
