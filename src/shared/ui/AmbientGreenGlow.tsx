import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Circle, RadialGradient, vec } from '@shopify/react-native-skia';

/**
 * Signature Dicey ambient green/lime atmospheric glow used consistently
 * across Settings, Screens (Profile, Waiting Room, Rules, Auth, Friends, Lobby),
 * Sheets, and Dialogs.
 */
export const AmbientGreenGlow = memo(function AmbientGreenGlow({
  width,
  height = 180,
  dark,
  subtle = false,
}: {
  width: number;
  height?: number;
  dark: boolean;
  /** Use a softer intensity for compact surfaces like sheets and dialogs. */
  subtle?: boolean;
}) {
  if (width <= 0 || height <= 0) return null;

  const primaryRadius = Math.max(150, Math.min(width * 0.62, 260));
  const primaryCx = width - Math.min(48, width * 0.14);
  const primaryCy = 10;

  const secondaryRadius = Math.max(110, Math.min(width * 0.44, 190));
  const secondaryCx = Math.min(54, width * 0.18);
  const secondaryCy = -10;

  const primaryColors = dark
    ? subtle
      ? ['rgba(184, 240, 62, 0.14)', 'rgba(184, 240, 62, 0.03)', 'rgba(184, 240, 62, 0)']
      : ['rgba(184, 240, 62, 0.20)', 'rgba(184, 240, 62, 0.05)', 'rgba(184, 240, 62, 0)']
    : subtle
      ? ['rgba(184, 240, 62, 0.24)', 'rgba(47, 111, 78, 0.05)', 'rgba(184, 240, 62, 0)']
      : ['rgba(184, 240, 62, 0.34)', 'rgba(47, 111, 78, 0.08)', 'rgba(184, 240, 62, 0)'];

  const secondaryColors = dark
    ? subtle
      ? ['rgba(47, 111, 78, 0.12)', 'rgba(47, 111, 78, 0)']
      : ['rgba(47, 111, 78, 0.18)', 'rgba(47, 111, 78, 0)']
    : subtle
      ? ['rgba(184, 240, 62, 0.12)', 'rgba(184, 240, 62, 0)']
      : ['rgba(184, 240, 62, 0.18)', 'rgba(184, 240, 62, 0)'];

  return (
    <View pointerEvents="none" style={[styles.wrap, { height }]}>
      <Canvas style={{ width, height }}>
        <Circle cx={primaryCx} cy={primaryCy} r={primaryRadius}>
          <RadialGradient
            c={vec(primaryCx, primaryCy)}
            r={primaryRadius}
            colors={primaryColors}
          />
        </Circle>
        <Circle cx={secondaryCx} cy={secondaryCy} r={secondaryRadius}>
          <RadialGradient
            c={vec(secondaryCx, secondaryCy)}
            r={secondaryRadius}
            colors={secondaryColors}
          />
        </Circle>
      </Canvas>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
