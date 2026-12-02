import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

export function BottomDock(props: BottomTabBarProps) {
  return (
    <WithSkiaWeb
      opts={{ locateFile: (file: string) => `/${file}` }}
      getComponent={() => import('./BottomDockView')}
      componentProps={props}
      fallback={null}
    />
  );
}
