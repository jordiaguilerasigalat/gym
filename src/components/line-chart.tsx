import { useState } from 'react';
import { Text as RNText, View } from 'react-native';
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

type DualProps = {
  points: { label: string; a: number | null; b: number | null }[];
  formatA: (v: number) => string;
  formatB: (v: number) => string;
  labelA: string;
  labelB: string;
  height?: number;
};

/** Dues sèries amb escales pròpies (esquerra i dreta) sobre el mateix temps. */
export function DualLineChart({ points, formatA, formatB, labelA, labelB, height = 200 }: DualProps) {
  const c = useColors();
  const [width, setWidth] = useState(0);
  const padL = 44;
  const padR = 44;
  const padT = 14;
  const padB = 26;
  const innerW = Math.max(1, width - padL - padR);
  const innerH = height - padT - padB;
  const x = (i: number) => padL + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const scale = (vals: number[]) => {
    let min = Math.min(...vals);
    let max = Math.max(...vals);
    if (min === max) {
      min -= 1;
      max += 1;
    }
    const pad = (max - min) * 0.1;
    return { min: min - pad, max: max + pad };
  };
  const as = points.map((p) => p.a).filter((v): v is number => v != null);
  const bs = points.map((p) => p.b).filter((v): v is number => v != null);
  const sa = as.length ? scale(as) : null;
  const sb = bs.length ? scale(bs) : null;
  const y = (v: number, s: { min: number; max: number }) => padT + innerH - ((v - s.min) / (s.max - s.min)) * innerH;
  const labelEvery = Math.max(1, Math.ceil(points.length / 5));
  const line = (key: 'a' | 'b', s: { min: number; max: number } | null, color: string) => {
    if (!s) return null;
    const pts = points.map((p, i) => (p[key] != null ? `${x(i)},${y(p[key]!, s)}` : null)).filter(Boolean);
    return (
      <>
        {pts.length > 1 && <Polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" />}
        {points.map((p, i) => (p[key] != null ? <Circle key={`${key}${i}`} cx={x(i)} cy={y(p[key]!, s)} r={3.5} fill={color} /> : null))}
      </>
    );
  };
  return (
    <View style={{ gap: 6 }}>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }}>
        {width > 0 && (
          <Svg width={width} height={height}>
            {[0, 0.5, 1].map((t) => (
              <Line key={t} x1={padL} x2={width - padR} y1={padT + innerH * t} y2={padT + innerH * t} stroke={c.border} strokeDasharray="3 4" />
            ))}
            {sa &&
              [0, 1].map((t) => (
                <SvgText key={`a${t}`} x={padL - 6} y={padT + innerH * (1 - t) + 4} fontSize={11} fill={c.accent} textAnchor="end">
                  {formatA(sa.min + (sa.max - sa.min) * t)}
                </SvgText>
              ))}
            {sb &&
              [0, 1].map((t) => (
                <SvgText key={`b${t}`} x={width - padR + 6} y={padT + innerH * (1 - t) + 4} fontSize={11} fill={c.success} textAnchor="start">
                  {formatB(sb.min + (sb.max - sb.min) * t)}
                </SvgText>
              ))}
            {line('a', sa, c.accent)}
            {line('b', sb, c.success)}
            {points.map((p, i) =>
              i % labelEvery === 0 || i === points.length - 1 ? (
                <SvgText key={`l${i}`} x={x(i)} y={height - 8} fontSize={10} fill={c.textSecondary} textAnchor="middle">
                  {p.label}
                </SvgText>
              ) : null,
            )}
          </Svg>
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: 16, justifyContent: 'center' }}>
        <Legend color={c.accent} label={labelA} />
        <Legend color={c.success} label={labelB} />
      </View>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 14, height: 4, borderRadius: 2, backgroundColor: color }} />
      <SvgLabel color={c.textSecondary}>{label}</SvgLabel>
    </View>
  );
}

function SvgLabel({ children, color }: { children: string; color: string }) {
  return <RNText style={{ color, fontSize: 12 }}>{children}</RNText>;
}
