import { useCallback } from 'react';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { BottomDock } from './BottomDock';
import { useTheme } from '../shared/ui/theme';

export default function TabsLayout() {
  const t = useTheme();

  const renderTabBar = useCallback((props: BottomTabBarProps) => <BottomDock {...props} />, []);

  return (
    <Tabs
      detachInactiveScreens={false}
      tabBar={renderTabBar}
      screenOptions={{
        headerShown: false,
        lazy: true,
        freezeOnBlur: true,
        animation: 'none',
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
