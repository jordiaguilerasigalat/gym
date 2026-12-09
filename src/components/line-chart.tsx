import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';

import { useColors } from '@/constants/theme';

export type ChartPoint = { label: string; value: number; highlight?: boolean };

type Props = {
  points: ChartPoint[];
  format: (v: number) => string;
  height?: number;
};

/** Gràfica de línia senzilla: eix Y amb mínim i màxim, punt més alt destacat. */
export function LineChart({ points, format, height = 200 }: Props) {
  const c = useColors();
  const [width, setWidth] = useState(0);

  const padL = 44;
  const padR = 14;
  const padT = 14;
  const padB = 26;

  const values = points.map((p) => p.value);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) {
    min = min - 1;
    max = max + 1;
  }
  const range = max - min;
  min = Math.max(0, min - range * 0.1);
  max = max + range * 0.1;

  const innerW = Math.max(1, width - padL - padR);
  const innerH = height - padT - padB;
  const x = (i: number) => padL + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => padT + innerH - ((v - min) / (max - min)) * innerH;

  const maxIdx = values.indexOf(Math.max(...values));
  const labelEvery = Math.max(1, Math.ceil(points.length / 5));

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }}>
      {width > 0 && (
        <Svg width={width} height={height}>
          {[0, 0.5, 1].map((t) => {
            const v = min + (max - min) * t;
            const yy = y(v);
            return (
              <Line key={t} x1={padL} x2={width - padR} y1={yy} y2={yy} stroke={c.border} strokeWidth={1} strokeDasharray="3 4" />
            );
          })}
          {[0, 1].map((t) => {
            const v = min + (max - min) * t;
            return (
              <SvgText key={t} x={padL - 6} y={y(v) + 4} fontSize={11} fill={c.textSecondary} textAnchor="end">
                {format(v)}
              </SvgText>
            );
          })}
          {points.length > 1 && (
            <Polyline
              points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')}
              fill="none"
              stroke={c.accent}
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}
          {points.map((p, i) => (
            <Circle
              key={i}
              cx={x(i)}
              cy={y(p.value)}
              r={i === maxIdx ? 5.5 : 3.5}
              fill={i === maxIdx ? c.success : c.accent}
              stroke={c.card}
              strokeWidth={1.5}
            />
          ))}
          {points.map((p, i) =>
            i % labelEvery === 0 || i === points.length - 1 ? (
              <SvgText key={`l${i}`} x={x(i)} y={height - 8} fontSize={10} fill={c.textSecondary} textAnchor="middle">
                {p.label}
              </SvgText>
            ) : null,
          )}
          <SvgText
            x={Math.min(x(maxIdx), width - padR - 4)}
            y={Math.max(11, y(values[maxIdx]) - 9)}
            fontSize={11}
            fontWeight="bold"
            fill={c.success}
            textAnchor={x(maxIdx) > width - 60 ? 'end' : 'middle'}>
            {format(values[maxIdx])}
          </SvgText>
        </Svg>
      )}
    </View>
  );
}
