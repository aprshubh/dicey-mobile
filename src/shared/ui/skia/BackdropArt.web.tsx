import React, { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

/**
 * CanvasKit-independent SVG top backdrop waves for Expo Web.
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
  if (width <= 0) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { height: h }]}>
      <svg
        width={width}
        height={h}
        viewBox={`0 0 ${width} ${h}`}
        aria-hidden="true"
        style={{ display: 'block', width: '100%', height: h }}
      >
        <path
          d={paths.topRight}
          fill={dark ? 'rgba(118, 185, 42, 0.11)' : 'rgba(218, 240, 178, 0.55)'}
        />
        <path
          d={paths.cornerAccent}
          fill={dark ? 'rgba(138, 210, 48, 0.2)' : 'rgba(168, 224, 96, 0.68)'}
        />
        <path
          d="M 0 0 L 24 0 C 16 14, 10 26, 0 38 Z"
          fill={dark ? 'rgba(130, 200, 44, 0.16)' : 'rgba(176, 226, 108, 0.52)'}
        />
        <path
          d={paths.ribbon}
          fill={dark ? 'rgba(116, 184, 38, 0.08)' : 'rgba(214, 238, 166, 0.36)'}
        />
      </svg>
    </View>
  );
});
