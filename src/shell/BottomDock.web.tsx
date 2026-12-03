import type { BottomTabBarProps } from 'expo-router/js-tabs';
import BottomDockView from './BottomDockView';

export function BottomDock(props: BottomTabBarProps) {
  return <BottomDockView {...props} />;
}
