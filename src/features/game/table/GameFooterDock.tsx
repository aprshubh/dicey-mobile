import React, { memo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Slider from '@react-native-community/slider';
import type { GameType, PlayerColor } from '../../../shared/domain/types';
import {
  hapticMicroTick,
  hapticSelect,
  hapticToggle,
} from '../../../shared/ui/haptics';
import { Choices } from '../../../shared/ui/fields';
import { Btn, Label, PillBadge } from '../../../shared/ui/primitives';
import { RaisedButton } from '../../../shared/ui/RaisedButton';
import { Sheet } from '../../../shared/ui/Sheet';
import { StickyFooterShell } from '../../../shared/ui/StickyFooterShell';
import { VectorIcon, type VectorIconName } from '../../../shared/ui/skia/VectorIcons';
import { forest, forestMid, ink, lime, limeBorder, row, useTheme } from '../../../shared/ui/theme';
import { usePrefs } from '../../settings/preferences';
import { COLOR_HEX } from '../board/colors';
import { gameName } from '../game-name';

export type GameFooterAction = {
  key: string;
  label: string;
  icon: VectorIconName;
  active?: boolean;
  badge?: number;
  accessibilityLabel?: string;
  onPress: () => void;
};

const QUICK_RULES: Record<GameType, { title: string; body: string }[]> = {
  ludo: [
    {
      title: 'Roll a 6 to enter',
      body: 'Bring a pawn out from your home yard onto your colored start tile whenever you roll a 6.',
    },
    {
      title: 'Safe stars & captures',
      body: 'Start squares and star tiles protect all pawns. Landing on an opponent elsewhere sends them back and awards a bonus roll.',
    },
    {
      title: 'Triple-6 forfeit',
      body: 'Rolling three consecutive 6s forfeits that third roll and passes the turn.',
    },
    {
      title: 'Exact roll to finish',
      body: 'Enter your colored home column and roll the exact number to reach the center triangle.',
    },
  ],
  snakes_and_ladders: [
    {
      title: 'Race from 1 to 100',
      body: 'Roll the die to advance along the 1–100 grid. First player to land on square 100 wins.',
    },
    {
      title: 'Ladders & Snakes',
      body: 'Land at the base of a ladder to climb straight up. Land on a snake head and slide down to its tail.',
    },
    {
      title: 'Bonus rolls & triple-6',
      body: 'Rolling a 6 gives a bonus roll, but three consecutive 6s forfeits the turn.',
    },
    {
      title: 'Exact finish',
      body: 'You need the exact roll to land on 100 — overshooting keeps your piece in place.',
    },
  ],
};

const TOGGLE_LABELS = {
  sound: 'Master sound',
  sfx: 'Sound effects',
  music: 'Background music',
  haptics: 'Haptic feedback',
} as const;

const SLIDER_LABELS = {
  sfxVolume: 'Effects',
  musicVolume: 'Music',
  voiceVolume: 'Voice chat',
} as const;

const FooterActionButton = memo(function FooterActionButton({
  item,
  activeBg,
  activeColor,
  idleColor,
}: {
  item: GameFooterAction;
  activeBg: string;
  activeColor: string;
  idleColor: string;
}) {
  const color = item.active ? activeColor : idleColor;
  return (
    <Pressable
      onPress={item.onPress}
      accessibilityRole="button"
      accessibilityLabel={
        item.accessibilityLabel ??
        (item.badge ? `${item.label}, ${item.badge} unread` : item.label)
      }
      accessibilityState={{ selected: !!item.active }}
      style={({ pressed }) => [
        styles.actionBtn,
        item.active && { backgroundColor: activeBg },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.iconWrap}>
        <VectorIcon name={item.icon} size={20} color={color} />
        {!!item.badge && item.badge > 0 && (
          <View style={styles.badgePill}>
            <Text style={styles.badgeText}>
              {item.badge > 9 ? '9+' : item.badge}
            </Text>
          </View>
        )}
      </View>
      <Text
        numberOfLines={1}
        style={[
          styles.actionLabel,
          item.active && styles.actionLabelActive,
          { color },
        ]}
      >
        {item.label}
      </Text>
    </Pressable>
  );
});

/**
 * Isolated settings sheet so GameFooterDock does not subscribe to theme/volume/sfx/music prefs while closed.
 */
const TableSettingsSheet = memo(function TableSettingsSheet({
  onClose,
  onLeave,
}: {
  onClose: () => void;
  onLeave: () => void;
}) {
  const t = useTheme();
  const themePref = usePrefs((s) => s.theme);
  const sound = usePrefs((s) => s.sound);
  const sfx = usePrefs((s) => s.sfx);
  const music = usePrefs((s) => s.music);
  const haptics = usePrefs((s) => s.haptics);
  const sfxVolume = usePrefs((s) => s.sfxVolume);
  const musicVolume = usePrefs((s) => s.musicVolume);
  const voiceVolume = usePrefs((s) => s.voiceVolume);
  const [draftVolumes, setDraftVolumes] = useState<
    Partial<Record<keyof typeof SLIDER_LABELS, number>>
  >({});

  const toggleValues = { sound, sfx, music, haptics };
  const volumeValues = { sfxVolume, musicVolume, voiceVolume };

  return (
    <Sheet
      compact
      title="Table settings"
      onClose={onClose}
      footer={
        <Btn
          danger
          title="Leave match"
          onPress={() => {
            onClose();
            onLeave();
          }}
        />
      }
    >
      <View
        style={[
          styles.sheetCard,
          { backgroundColor: t.surface, borderColor: t.line },
        ]}
      >
        <Label bold size={15}>
          Appearance
        </Label>
        <Choices
          compact
          title="Theme"
          values={['System', 'Light', 'Dark'] as const}
          value={themePref}
          onPick={(theme) => usePrefs.setState({ theme })}
        />
      </View>

      <View
        style={[
          styles.sheetCard,
          { backgroundColor: t.surface, borderColor: t.line },
        ]}
      >
        <Label bold size={15}>
          Sound & Haptics
        </Label>
        {(['sound', 'sfx', 'music', 'haptics'] as const).map((k, idx) => (
          <View
            key={k}
            style={[
              row,
              {
                flexWrap: 'nowrap',
                paddingTop: idx === 0 ? 2 : 8,
                borderTopWidth: idx === 0 ? 0 : 1,
                borderTopColor: t.divider,
              },
            ]}
          >
            <Label size={14.5} style={{ flex: 1 }}>
              {TOGGLE_LABELS[k]}
            </Label>
            <Switch
              accessibilityLabel={TOGGLE_LABELS[k]}
              value={toggleValues[k]}
              trackColor={{ false: t.divider, true: limeBorder }}
              thumbColor={toggleValues[k] ? forestMid : t.surface}
              onValueChange={(v) => {
                usePrefs.setState({ [k]: v });
                hapticToggle(v);
              }}
            />
          </View>
        ))}
      </View>

      <View
        style={[
          styles.sheetCard,
          { backgroundColor: t.surface, borderColor: t.line },
        ]}
      >
        <Label bold size={15}>
          Volume Mixer
        </Label>
        {(['sfxVolume', 'musicVolume', 'voiceVolume'] as const).map((k) => {
          const displayed = draftVolumes[k] ?? volumeValues[k];
          return (
            <View key={k} style={{ gap: 2 }}>
              <View style={[row, { justifyContent: 'space-between' }]}>
                <Label bold size={13} color={t.soft}>
                  {SLIDER_LABELS[k]}
                </Label>
                <PillBadge text={`${Math.round(displayed * 100)}%`} />
              </View>
              <Slider
                accessibilityLabel={SLIDER_LABELS[k]}
                minimumValue={0}
                maximumValue={1}
                step={0.05}
                value={displayed}
                onValueChange={(v) => {
                  setDraftVolumes((prev) => {
                    if (prev[k] === v) return prev;
                    hapticMicroTick();
                    return { ...prev, [k]: v };
                  });
                }}
                onSlidingComplete={(v) => {
                  usePrefs.setState({ [k]: v });
                  setDraftVolumes((prev) => {
                    const next = { ...prev };
                    delete next[k];
                    return next;
                  });
                }}
                minimumTrackTintColor={forestMid}
                maximumTrackTintColor={t.divider}
                thumbTintColor={limeBorder}
              />
            </View>
          );
        })}
      </View>
    </Sheet>
  );
});

const QuickRulesSheet = memo(function QuickRulesSheet({
  gameType,
  onClose,
}: {
  gameType: GameType;
  onClose: () => void;
}) {
  const t = useTheme();
  return (
    <Sheet compact title={`${gameName(gameType)} rules`} onClose={onClose}>
      {QUICK_RULES[gameType].map((rule, idx) => (
        <View
          key={rule.title}
          style={[
            styles.sheetCard,
            { backgroundColor: t.surface, borderColor: t.line },
          ]}
        >
          <View style={styles.ruleHeader}>
            <View style={[styles.ruleNum, { backgroundColor: t.softGreen }]}>
              <Text style={[styles.ruleNumText, { color: t.softGreenInk }]}>
                {idx + 1}
              </Text>
            </View>
            <Label bold size={15} style={{ flex: 1 }}>
              {rule.title}
            </Label>
          </View>
          <Label size={13.5} color={t.soft}>
            {rule.body}
          </Label>
        </View>
      ))}
    </Sheet>
  );
});

export const GameFooterDock = memo(function GameFooterDock({
  gameType,
  activePlayerName,
  activePlayerColor,
  canRoll,
  canMove,
  rolling,
  diceValue,
  finished,
  busy,
  rematchLabel,
  onRoll,
  onRematch,
  onLeave,
  onOpenChat,
  chatUnread = 0,
  voiceSupported = false,
  micEnabled = false,
  onToggleMic,
  onLayout,
}: {
  gameType: GameType;
  activePlayerName: string;
  activePlayerColor: PlayerColor;
  canRoll: boolean;
  canMove: boolean;
  rolling: boolean;
  diceValue?: number | null;
  finished: boolean;
  busy?: boolean;
  rematchLabel: string;
  onRoll: () => void;
  onRematch: () => void;
  onLeave: () => void;
  onOpenChat?: () => void;
  chatUnread?: number;
  voiceSupported?: boolean;
  micEnabled?: boolean;
  onToggleMic?: () => void;
  onLayout?: (e: LayoutChangeEvent) => void;
}) {
  const t = useTheme();
  const soundEnabled = usePrefs((s) => s.sound);
  const hapticsEnabled = usePrefs((s) => s.haptics);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);

  const activeBg = t.dark ? 'rgba(142, 224, 36, 0.16)' : '#e4f3cc';
  const activeColor = t.dark ? '#a8eb34' : forestMid;
  const idleColor = t.dark ? '#93a095' : '#646d65';

  const actions: GameFooterAction[] = [];

  if (onOpenChat) {
    actions.push({
      key: 'chat',
      label: 'Chat',
      icon: 'chat',
      badge: chatUnread,
      active: chatUnread > 0,
      onPress: () => {
        hapticSelect();
        onOpenChat();
      },
    });
  }

  if (voiceSupported && onToggleMic) {
    actions.push({
      key: 'mic',
      label: micEnabled ? 'Mic On' : 'Mic',
      icon: micEnabled ? 'mic' : 'micOff',
      active: micEnabled,
      accessibilityLabel: micEnabled ? 'Mute microphone' : 'Unmute microphone',
      onPress: () => {
        hapticToggle(!micEnabled);
        onToggleMic();
      },
    });
  }

  actions.push({
    key: 'sound',
    label: soundEnabled ? 'Sound' : 'Muted',
    icon: soundEnabled ? 'volume' : 'volumeOff',
    active: soundEnabled,
    accessibilityLabel: soundEnabled ? 'Mute sound' : 'Unmute sound',
    onPress: () => {
      const next = !soundEnabled;
      usePrefs.setState({ sound: next });
      hapticToggle(next);
    },
  });

  if (!voiceSupported) {
    actions.push({
      key: 'haptics',
      label: 'Haptics',
      icon: 'haptics',
      active: hapticsEnabled,
      accessibilityLabel: hapticsEnabled ? 'Disable haptics' : 'Enable haptics',
      onPress: () => {
        const next = !hapticsEnabled;
        usePrefs.setState({ haptics: next });
        hapticToggle(next);
      },
    });
  }

  actions.push({
    key: 'rules',
    label: 'Rules',
    icon: 'book',
    onPress: () => {
      hapticSelect();
      setRulesOpen(true);
    },
  });

  actions.push({
    key: 'settings',
    label: 'Settings',
    icon: 'settings',
    onPress: () => {
      hapticSelect();
      setSettingsOpen(true);
    },
  });

  const turnColor = COLOR_HEX[activePlayerColor];

  return (
    <>
      <StickyFooterShell onLayout={onLayout} style={styles.shellOverride}>
        {/* Top contextual action / turn status bar */}
        {finished ? (
          <RaisedButton
            fill={lime}
            edge={t.dark ? '#d2ff62' : limeBorder}
            radius={14}
            depth={2}
            haptic="primary"
            disabled={busy}
            accessibilityLabel={rematchLabel}
            onPress={onRematch}
            faceStyle={styles.primaryBarFace}
          >
            <View style={styles.primaryBarRow}>
              <VectorIcon name="play" size={14} color={ink} />
              <Text style={styles.primaryBarText}>{rematchLabel}</Text>
            </View>
          </RaisedButton>
        ) : canRoll ? (
          <RaisedButton
            fill={lime}
            edge={t.dark ? '#d2ff62' : limeBorder}
            radius={14}
            depth={2}
            haptic="primary"
            accessibilityLabel="Roll Dice"
            onPress={onRoll}
            faceStyle={styles.primaryBarFace}
          >
            <View style={styles.primaryBarRow}>
              <View style={styles.diceBadge}>
                <VectorIcon name="dice" size={15} color={lime} />
              </View>
              <Text style={styles.primaryBarText}>Roll Dice</Text>
            </View>
          </RaisedButton>
        ) : (
          <View
            accessibilityLiveRegion="polite"
            style={[
              styles.statusPill,
              {
                backgroundColor: canMove ? t.softGreen : t.muted,
                borderColor: canMove ? t.mintBorder : t.line,
              },
            ]}
          >
            <View style={[styles.playerDot, { backgroundColor: turnColor }]} />
            <Text
              numberOfLines={1}
              style={[
                styles.statusText,
                { color: canMove ? t.softGreenInk : t.ink },
              ]}
            >
              {rolling
                ? 'Rolling dice…'
                : canMove
                  ? `Rolled ${diceValue ?? ''} · Tap a highlighted pawn`
                  : `${activePlayerName}'s turn`}
            </Text>
          </View>
        )}

        {/* Bottom icon actions row */}
        <View style={styles.actionRow}>
          {actions.map((item) => (
            <FooterActionButton
              key={item.key}
              item={item}
              activeBg={activeBg}
              activeColor={activeColor}
              idleColor={idleColor}
            />
          ))}
        </View>
      </StickyFooterShell>

      {settingsOpen && (
        <TableSettingsSheet
          onClose={() => setSettingsOpen(false)}
          onLeave={onLeave}
        />
      )}

      {rulesOpen && (
        <QuickRulesSheet
          gameType={gameType}
          onClose={() => setRulesOpen(false)}
        />
      )}
    </>
  );
});

const styles = StyleSheet.create({
  shellOverride: {
    paddingTop: 8,
  },
  primaryBarFace: {
    width: '100%',
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  diceBadge: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: forest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBarText: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 15,
    letterSpacing: -0.2,
    color: ink,
  },
  statusPill: {
    width: '100%',
    minHeight: 38,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  playerDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  statusText: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 13,
    letterSpacing: -0.1,
    flexShrink: 1,
  },
  actionRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 14,
    gap: 3,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontFamily: 'SpaceGrotesk_500Medium',
    fontSize: 11,
  },
  actionLabelActive: {
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  badgePill: {
    position: 'absolute',
    right: -9,
    top: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: '#e8342a',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  badgeText: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 9.5,
    color: '#ffffff',
    lineHeight: 11,
  },
  pressed: {
    opacity: 0.76,
    transform: [{ scale: 0.97 }],
  },
  sheetCard: {
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  ruleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ruleNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleNumText: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 12.5,
  },
});
