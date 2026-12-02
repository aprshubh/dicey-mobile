import { useCallback } from 'react';
import { Easing } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useReducedMotion } from 'react-native-reanimated';
import { BottomDock } from './BottomDock';
import { useTheme } from '../shared/ui/theme';

const TAB_TRANSITION_SPEC = {
  animation: 'timing' as const,
  config: {
    duration: 95,
    easing: Easing.out(Easing.cubic),
  },
};

export default function TabsLayout() {
  const t = useTheme();
  const reduced = useReducedMotion();

  const renderTabBar = useCallback((props: BottomTabBarProps) => <BottomDock {...props} />, []);

  return (
    <Tabs
      detachInactiveScreens={false}
      tabBar={renderTabBar}
      screenOptions={{
        headerShown: false,
        lazy: false,
        freezeOnBlur: true,
        animation: reduced ? 'none' : 'fade',
        transitionSpec: TAB_TRANSITION_SPEC,
        sceneStyle: { backgroundColor: t.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="friends" options={{ title: 'Friends' }} />
      <Tabs.Screen name="rules" options={{ title: 'Rules' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
