import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { usePrefs } from '../../features/settings/preferences';

function enabled() {
  return Platform.OS !== 'web' && usePrefs.getState().haptics;
}

const isAndroid = Platform.OS === 'android';

/**
 * Fires a single crisp hardware haptic primitive.
 * Android uses native HapticFeedbackConstants (LRA crisp clicks) instead of legacy Vibrator buzz.
 * iOS uses Taptic Engine Rigid/Selection/Impact primitives for dry mechanical clicks.
 */
function fire(
  android: Haptics.AndroidHaptics,
  ios: () => Promise<void>,
) {
  if (!enabled()) return;
  const promise = isAndroid
    ? Haptics.performAndroidHapticsAsync(android)
    : ios();
  void promise.catch(() => undefined);
}

/** Active choreographed pattern timers keyed by channel so overlapping cues cancel cleanly. */
const activePatterns = new Map<string, ReturnType<typeof setTimeout>[]>();

function cancelPattern(channel: string) {
  const timers = activePatterns.get(channel);
  if (!timers) return;
  timers.forEach(clearTimeout);
  activePatterns.delete(channel);
}

/** Cancels all pending choreographed haptic patterns (e.g., when backgrounding or leaving a table). */
export function cancelAllHaptics() {
  for (const timers of activePatterns.values()) {
    timers.forEach(clearTimeout);
  }
  activePatterns.clear();
}

function runPattern(
  channel: string,
  steps: readonly { delay: number; fn: () => void }[],
) {
  if (!enabled()) return;
  cancelPattern(channel);
  const timers: ReturnType<typeof setTimeout>[] = [];
  for (const step of steps) {
    if (step.delay === 0) {
      step.fn();
    } else {
      timers.push(setTimeout(step.fn, step.delay));
    }
  }
  if (timers.length > 0) {
    activePatterns.set(channel, timers);
  }
}

/**
 * Ultra-crisp micro "kat" tick — the building block for mechanical dials, hops, and detents.
 */
export function hapticTick() {
  fire(
    Haptics.AndroidHaptics.Clock_Tick,
    () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid),
  );
}

/**
 * Feather-light rapid tick for fast multi-step sequences (dice rattle, ladder climb, sliders).
 */
export function hapticMicroTick() {
  fire(
    Haptics.AndroidHaptics.Segment_Frequent_Tick,
    () => Haptics.selectionAsync(),
  );
}

/**
 * Tactile press-down click when a finger depresses a mechanical button or die.
 * Pair with hapticTap / hapticSelect on press release for the dual "kat-kat" switch feel.
 */
export function hapticPressIn() {
  fire(
    Haptics.AndroidHaptics.Keyboard_Press,
    () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid),
  );
}

/** Subtle crisp click for standard buttons & icons. */
export function hapticTap() {
  fire(
    Haptics.AndroidHaptics.Clock_Tick,
    () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid),
  );
}

/** Crisp tactile detent tick for tabs, chips, and game/mode toggles. */
export function hapticSelect() {
  fire(
    Haptics.AndroidHaptics.Segment_Tick,
    () => Haptics.selectionAsync(),
  );
}

/** Distinct crisp mechanical switch click for ON vs OFF toggles. */
export function hapticToggle(on: boolean) {
  fire(
    on ? Haptics.AndroidHaptics.Toggle_On : Haptics.AndroidHaptics.Toggle_Off,
    () =>
      Haptics.impactAsync(
        on ? Haptics.ImpactFeedbackStyle.Rigid : Haptics.ImpactFeedbackStyle.Light,
      ),
  );
}

/** Satisfying crisp double-step detent for primary CTAs and play mode cards. */
export function hapticPrimary() {
  fire(
    Haptics.AndroidHaptics.Context_Click,
    () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  );
}

/** Crisp mechanical pick-up snap when tapping a legal board pawn. */
export function hapticTokenPick() {
  fire(
    Haptics.AndroidHaptics.Context_Click,
    () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid),
  );
}

/** Crisp pawn hop tick — fired on every board step for the rhythmic "kat-kat-kat" travel feel. */
export function hapticHop(step = 0) {
  if (step === 0) {
    fire(
      Haptics.AndroidHaptics.Keyboard_Tap,
      () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid),
    );
  } else {
    hapticTick();
  }
}

/** Decelerating mechanical "kat-kat-kat-kat" dice tumble synced to DICE_ROLL_MS (860ms). */
export function hapticDiceRoll() {
  runPattern('dice', [
    { delay: 0, fn: () => hapticPressIn() },
    { delay: 75, fn: () => hapticMicroTick() },
    { delay: 165, fn: () => hapticTick() },
    { delay: 275, fn: () => hapticTick() },
    { delay: 410, fn: () => hapticTick() },
    { delay: 570, fn: () => hapticMicroTick() },
    {
      delay: 750,
      fn: () =>
        fire(
          Haptics.AndroidHaptics.Context_Click,
          () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
        ),
    },
  ]);
}

/** Celebratory crisp double-kat when rolling a 6. */
export function hapticSix() {
  runPattern('cue', [
    {
      delay: 0,
      fn: () =>
        fire(
          Haptics.AndroidHaptics.Confirm,
          () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid),
        ),
    },
    {
      delay: 85,
      fn: () =>
        fire(
          Haptics.AndroidHaptics.Context_Click,
          () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
        ),
    },
  ]);
}

/** Crisp lock-in double-tick when landing on a safe star tile. */
export function hapticSafe() {
  runPattern('cue', [
    { delay: 0, fn: () => hapticTick() },
    { delay: 65, fn: () => hapticPrimary() },
  ]);
}

/** Heavy authoritative strike when capturing an opponent pawn. */
export function hapticCapture() {
  runPattern('cue', [
    {
      delay: 0,
      fn: () =>
        fire(
          Haptics.AndroidHaptics.Long_Press,
          () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy),
        ),
    },
    {
      delay: 70,
      fn: () =>
        fire(
          Haptics.AndroidHaptics.Context_Click,
          () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid),
        ),
    },
  ]);
}

/** Crisp mechanical thud when a captured pawn lands back in base. */
export function hapticCaptureLand() {
  fire(
    Haptics.AndroidHaptics.Keyboard_Tap,
    () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  );
}

/** Ascending rapid "kat-kat-kat-kat" ratchet for climbing a ladder. */
export function hapticLadder() {
  runPattern('glide', [
    { delay: 0, fn: () => hapticTick() },
    { delay: 95, fn: () => hapticTick() },
    { delay: 185, fn: () => hapticTick() },
    { delay: 270, fn: () => hapticTick() },
    { delay: 350, fn: () => hapticTick() },
    {
      delay: 440,
      fn: () =>
        fire(
          Haptics.AndroidHaptics.Confirm,
          () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
        ),
    },
  ]);
}

/** Descending sharp warning cadence for sliding down a snake. */
export function hapticSnake() {
  runPattern('glide', [
    {
      delay: 0,
      fn: () =>
        fire(
          Haptics.AndroidHaptics.Reject,
          () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
        ),
    },
    { delay: 150, fn: () => hapticTick() },
    { delay: 320, fn: () => hapticMicroTick() },
  ]);
}

/** Crisp warning/reject for forfeit or no legal moves. */
export function hapticReject() {
  fire(
    Haptics.AndroidHaptics.Reject,
    () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
  );
}

/** Rewarding 3-beat crisp rhythm when a pawn reaches home. */
export function hapticHome() {
  runPattern('cue', [
    { delay: 0, fn: () => hapticTick() },
    { delay: 80, fn: () => hapticTick() },
    {
      delay: 165,
      fn: () =>
        fire(
          Haptics.AndroidHaptics.Confirm,
          () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
        ),
    },
  ]);
}

/** Grand celebratory crisp victory cadence. */
export function hapticWin() {
  runPattern('cue', [
    { delay: 0, fn: () => hapticTick() },
    { delay: 75, fn: () => hapticTick() },
    { delay: 150, fn: () => hapticPrimary() },
    {
      delay: 255,
      fn: () =>
        fire(
          Haptics.AndroidHaptics.Confirm,
          () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
        ),
    },
  ]);
}

/** Subtle crisp tick for incoming chat messages. */
export function hapticChat() {
  hapticMicroTick();
}
