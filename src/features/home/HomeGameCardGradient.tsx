import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Canvas, LinearGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import { limeBorder } from '../../shared/ui/theme';

export const HOME_GAME_CARD = {
  border: limeBorder,
  borderWidth: 2,
  radius: 17,
  fill: '#1d5b0d',
  title: '#ffffff',
  detail: '#d6f0b6',
};

const GRADIENT_COLORS = ['#2f7812', HOME_GAME_CARD.fill, '#164a0a'];

export function HomeGameCardGradient() {
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });

  const measure = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    setSize((current) => current.width === layout.width && current.height === layout.height
      ? current
      : { width: layout.width, height: layout.height });
  };

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={measure}>
      {width > 0 && height > 0 && (
        <Canvas style={{ width, height }}>
          <RoundedRect x={0} y={0} width={width} height={height} r={HOME_GAME_CARD.radius - HOME_GAME_CARD.borderWidth}>
            <LinearGradient start={vec(0, 0)} end={vec(width, height)} colors={GRADIENT_COLORS} />
          </RoundedRect>
        </Canvas>
      )}
    </View>
  );
}
