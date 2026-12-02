import { ActivityIndicator, View } from 'react-native';
import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { useTheme } from '../../shared/ui/theme';

export default function HomeScreenWeb() {
  const t = useTheme();
  return (
    <WithSkiaWeb
      opts={{ locateFile: (file: string) => `/${file}` }}
      getComponent={() => import('./HomeView')}
      fallback={
        <View
          style={{
            flex: 1,
            backgroundColor: t.dark ? '#121613' : '#faf7ef',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ActivityIndicator color="#347412" />
        </View>
      }
    />
  );
}
