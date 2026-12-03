import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { VectorIcon, type VectorIconName } from './skia/VectorIcons';
import { useTheme } from './theme';
import { RADIUS } from './tokens';

export type FooterAction = {
  key: string;
  label: string;
  icon: VectorIconName;
  active?: boolean;
  badge?: number;
  busy?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  onPress: () => void;
};

const FooterActionButton = memo(function FooterActionButton({
  item,
  activeBg,
  activeColor,
  idleColor,
  badgeBg,
  badgeBorder,
}: {
  item: FooterAction;
  activeBg: string;
  activeColor: string;
  idleColor: string;
  badgeBg: string;
  badgeBorder: string;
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
      accessibilityState={{ selected: !!item.active, busy: !!item.busy, disabled: !!(item.busy || item.disabled) }}
      disabled={item.busy || item.disabled}
      style={({ pressed }) => [
        styles.actionBtn,
        item.active && { backgroundColor: activeBg },
        (item.busy || item.disabled) && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.iconWrap}>
        <VectorIcon name={item.icon} size={20} color={color} />
        {!!item.badge && item.badge > 0 && (
          <View style={[styles.badgePill, { backgroundColor: badgeBg, borderColor: badgeBorder }]}>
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

export function FooterActionRow({ actions }: { actions: FooterAction[] }) {
  const t = useTheme();

  return (
    <View style={styles.actionRow}>
      {actions.map((item) => (
        <FooterActionButton
          key={item.key}
          item={item}
          activeBg={t.softGreen}
          activeColor={t.softGreenInk}
          idleColor={t.soft}
          badgeBg={t.danger}
          badgeBorder={t.surface}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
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
    borderRadius: RADIUS.iconButton,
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
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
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
  disabled: { opacity: 0.45 },
});
