import React, { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Path } from '@shopify/react-native-skia';

/**
 * Clean pastel-green organic curved waves across the top & behind the hero.
 */
export const TopBackdropArt = memo(function TopBackdropArt({
  width,
  dark,
}: {
  width: number;
  dark: boolean;
}) {
  const h = 250;
  const paths = useMemo(
    () => ({
      topRight: `M ${width * 0.42} 0 L ${width} 0 L ${width} 122 C ${width * 0.84} 110, ${width * 0.62} 84, ${width * 0.42} 0 Z`,
      cornerAccent: `M ${width * 0.86} 0 L ${width} 0 L ${width} 66 C ${width * 0.91} 52, ${width * 0.86} 26, ${width * 0.86} 0 Z`,
      ribbon: `M 0 112 Q ${width * 0.28} 76 ${width * 0.58} 118 T ${width} 84 L ${width} 214 Q ${width * 0.66} 236 ${width * 0.34} 206 T 0 220 Z`,
    }),
    [width],
  );
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { height: h }]}>
      <Canvas style={{ width, height: h }}>
        <Path
          path={paths.topRight}
          color={dark ? 'rgba(118, 185, 42, 0.11)' : 'rgba(218, 240, 178, 0.55)'}
        />
        <Path
          path={paths.cornerAccent}
          color={dark ? 'rgba(138, 210, 48, 0.2)' : 'rgba(168, 224, 96, 0.68)'}
        />
        <Path
          path="M 0 0 L 24 0 C 16 14, 10 26, 0 38 Z"
          color={dark ? 'rgba(130, 200, 44, 0.16)' : 'rgba(176, 226, 108, 0.52)'}
        />
        <Path
          path={paths.ribbon}
          color={dark ? 'rgba(116, 184, 38, 0.08)' : 'rgba(214, 238, 166, 0.36)'}
        />
      </Canvas>
    </View>
  );
});

/**
 * Two-layer smooth pastel-green footer hills extending seamlessly through the bottom gesture area.
 */
export const FooterWaveArt = memo(function FooterWaveArt({
  width,
  height = 112,
  dark,
}: {
  width: number;
  height?: number;
  dark: boolean;
}) {
  const paths = useMemo(
    () => ({
      back: `M 0 26 Q ${width * 0.22} 4 ${width * 0.52} 22 T ${width} 12 L ${width} ${height} L 0 ${height} Z`,
      front: `M 0 42 Q ${width * 0.3} 22 ${width * 0.64} 38 T ${width} 24 L ${width} ${height} L 0 ${height} Z`,
    }),
    [width, height],
  );
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height,
      }}
    >
      <Canvas style={{ width, height }}>
        <Path path={paths.back} color={dark ? '#172213' : '#e4f3c8'} />
        <Path path={paths.front} color={dark ? '#1c2b16' : '#d3ecac'} />
      </Canvas>
    </View>
  );
});
