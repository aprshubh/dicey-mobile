import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { StatusBar } from 'expo-status-bar';
import { loadAsync, useFonts } from 'expo-font';
import { SpaceGrotesk_500Medium } from '@expo-google-fonts/space-grotesk/500Medium';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { JetBrainsMono_600SemiBold } from '@expo-google-fonts/jetbrains-mono/600SemiBold';
import { AudioSession } from '../features/settings/audio';
import { AppStatusGate } from './AppStatusGate';
import { Session } from './Session';
import { captureException, setTelemetryRelease, trackEvent } from '../shared/observability/telemetry';
import { getAppInfo } from '../shared/app-config/app-info';
import { Btn, Card, Label } from '../shared/ui/primitives';
import { AnimatedKeyboardProvider } from '../shared/ui/keyboard';
import { lime, useTheme } from '../shared/ui/theme';

const info = getAppInfo();
setTelemetryRelease(info.version, info.buildNumber, info.platform);
const launchStarted = performance.now();

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const t = useTheme();
  useEffect(() => {
    captureException(error, { boundary: 'RootLayout' });
  }, [error]);
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: t.bg,
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <Card>
        <Label bold size={22}>
          Something went wrong
        </Label>
        <Label size={14} color={t.soft}>
          Dicey ran into an unexpected display or runtime issue. Your progress is safe — tap Try
          again to reload this screen.
        </Label>
        <Btn title="Try again" accent={lime} onPress={() => void retry()} />
      </Card>
    </View>
  );
}

export default function Layout() {
  const [fonts, error] = useFonts({
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
  });
  const t = useTheme();
  useEffect(() => {
    if (fonts || error) {
      trackEvent('app_shell_ready', { elapsedMs: Math.round(performance.now() - launchStarted) });
      void SplashScreen.hideAsync().catch(() => undefined);
      // Defer secondary monospace font (used for room codes, timers, OTPs) until after first render.
      void loadAsync({ JetBrainsMono_600SemiBold }).catch(() => undefined);
    }
  }, [fonts, error]);
  if (!fonts && !error) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: t.bg }}>
      <SafeAreaProvider>
        <AnimatedKeyboardProvider>
          <BottomSheetModalProvider>
            <StatusBar style={t.dark ? 'light' : 'dark'} />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: t.bg },
                freezeOnBlur: true,
                animation: Platform.OS === 'ios' ? 'default' : 'slide_from_right',
                animationDuration: Platform.OS === 'android' ? 180 : undefined,
                navigationBarColor: t.bg,
              }}
            >
              <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
              <Stack.Screen
                name="settings"
                options={{
                  presentation: 'transparentModal',
                  animation: 'none',
                  contentStyle: { backgroundColor: 'transparent' },
                }}
              />
              <Stack.Screen
                name="game/offline"
                options={{ gestureEnabled: false, animation: 'fade', animationDuration: 140 }}
              />
              <Stack.Screen
                name="room/[id]"
                options={{ gestureEnabled: false, animation: 'fade', animationDuration: 140 }}
              />
            </Stack>
            <Session />
            <AppStatusGate />
            <AudioSession />
          </BottomSheetModalProvider>
        </AnimatedKeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
