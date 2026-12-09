import { useEffect, useState } from 'react';
import { Image, Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useColors } from '@/constants/theme';
import { EXERCISE_IMAGES } from '@/data/images';
import { exercisePhotoUrl, onExercisePhotoChange } from '@/logic/photos';

/** Foto feta per l'usuari per a un exercici propi (només en este mòbil). */
export function useExercisePhoto(id: string): string | null {
  const [url, setUrl] = useState<{ id: string; url: string | null } | null>(null);
  const custom = id.startsWith('custom-');
  useEffect(() => {
    if (!custom) return;
    let alive = true;
    const load = () => exercisePhotoUrl(id).then((u) => alive && setUrl({ id, url: u }), () => {});
    load();
    const off = onExercisePhotoChange(load);
    return () => {
      alive = false;
      off();
    };
  }, [id, custom]);
  return url && url.id === id ? url.url : null;
}

export function hasExerciseImage(id: string) {
  return !!EXERCISE_IMAGES[id];
}

/**
 * Imatge de l'exercici que alterna la posició inicial i la final (com una animació).
 * Tocant-la es para o es torna a moure.
 */
export function ExerciseImage({
  id,
  height = 180,
  width,
  showLabel = true,
  style,
}: {
  id: string;
  height?: number;
  width?: number;
  showLabel?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  const frames = EXERCISE_IMAGES[id];
  const own = useExercisePhoto(id);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!frames || !playing) return;
    const t = setInterval(() => setFrame((f) => 1 - f), 1100);
    return () => clearInterval(t);
  }, [frames, playing]);

  if (!frames) {
    if (!own) return null;
    return (
      <View style={[{ height, width: width ?? '100%', borderRadius: 12, overflow: 'hidden', backgroundColor: c.input }, style]}>
        <Image source={{ uri: own }} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={playing ? 'Parar l’animació' : 'Moure l’animació'}
      onPress={() => setPlaying((p) => !p)}
      style={[{ height, width: width ?? '100%', borderRadius: 12, overflow: 'hidden', backgroundColor: c.input }, style]}>
      {frames.map((src, i) => (
        <Image
          key={i}
          source={src}
          resizeMode="cover"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%', opacity: frame === i ? 1 : 0 }}
        />
      ))}
      {showLabel && (
        <View
          style={{
            position: 'absolute',
            left: 8,
            bottom: 8,
            backgroundColor: 'rgba(0,0,0,0.6)',
            borderRadius: 8,
            paddingHorizontal: 8,
            paddingVertical: 3,
          }}>
          <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>
            {frame === 0 ? '1 · Inici' : '2 · Final'}
            {playing ? '' : '  ❚❚'}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/** Miniatura fixa (sense animació), per a llistes. */
export function ExerciseThumb({ id, size = 52 }: { id: string; size?: number }) {
  const c = useColors();
  const frames = EXERCISE_IMAGES[id];
  const own = useExercisePhoto(id);
  if (!frames) {
    if (own) return <Image source={{ uri: own }} resizeMode="cover" style={{ width: size, height: size, borderRadius: 8, backgroundColor: c.input }} />;
    return <View style={{ width: size, height: size, borderRadius: 8, backgroundColor: c.input }} />;
  }
  return <Image source={frames[1]} resizeMode="cover" style={{ width: size, height: size, borderRadius: 8, backgroundColor: c.input }} />;
}
