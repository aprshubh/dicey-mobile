import React, { memo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './theme';
import { FooterWaveArt, TopBackdropArt } from './skia/BackdropArt';

const AppBackdropView = memo(function AppBackdropView({
  showBottomWave = true,
}: {
  showBottomWave?: boolean;
}) {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bottomHeight = 72 + Math.max(insets.bottom, 12);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <TopBackdropArt width={width} dark={t.dark} />
      {showBottomWave && (
        <FooterWaveArt width={width} height={bottomHeight} dark={t.dark} />
      )}
    </View>
  );
});

export default AppBackdropView;
