import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { router } from 'expo-router';

export type MorphTriggerRef = RefObject<ComponentRef<typeof View> | null>;

export type MorphOrigin = {
  /** Horizontal center of the trigger button in window coordinates. */
  cx: number;
  /** Vertical center of the trigger button in window coordinates. */
  cy: number;
  /** Trigger button size (diameter). */
  size: number;
};

let lastOrigin: MorphOrigin | null = null;

export function getSettingsMorphOrigin(): MorphOrigin | null {
  return lastOrigin;
}

export function setSettingsMorphOrigin(origin: MorphOrigin | null) {
  lastOrigin = origin;
}

/**
 * Measures the trigger view in window coordinates so Settings can morph
 * smoothly out of (and back into) that exact corner button, then opens Settings.
 */
export function openSettingsFrom(triggerRef?: MorphTriggerRef) {
  const node = triggerRef?.current;
  if (node && typeof node.measureInWindow === 'function') {
    node.measureInWindow((x: number, y: number, width: number, height: number) => {
      if (width > 0 && height > 0) {
        lastOrigin = {
          cx: x + width / 2,
          cy: y + height / 2,
          size: Math.max(width, height),
        };
      }
      router.push('/settings');
    });
    return;
  }
  router.push('/settings');
}
