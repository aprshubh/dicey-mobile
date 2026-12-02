import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

export function AppBackdrop({ showBottomWave = true }: { showBottomWave?: boolean }) {
  return (
    <WithSkiaWeb
      opts={{ locateFile: (file: string) => `/${file}` }}
      getComponent={() => import('./AppBackdropView')}
      componentProps={{ showBottomWave }}
      fallback={null}
    />
  );
}
