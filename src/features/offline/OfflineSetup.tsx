import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Field } from '../../shared/ui/fields';
import { Btn, Label } from '../../shared/ui/primitives';
import { row, useTheme } from '../../shared/ui/theme';
import { COLOR_HEX } from '../game/board/colors';
import { startMatch, useMatch } from './match-store';
import { router } from 'expo-router';
import type { OfflineMode, PlayerColor } from '../../shared/domain/types';
import { Sheet } from '../../shared/ui/Sheet';
import { useMatchOptions } from '../game/setup/useMatchOptions';
import { useAccount } from '../account/account-store';

export function OfflineSetup({ mode, onClose }: { mode: OfflineMode; onClose: () => void }) {
  const { options, fields, playersField } = useMatchOptions({ compact: true });
  const t = useTheme();
  const vsComputer = mode === 'vs-computer';
  const humanName = useAccount((s) => s.user?.name.trim()) || 'You';
  const colorLabel = vsComputer ? 'Your color' : 'First player color';
  const hasSavedMatch = useMatch((s) => s.game !== null && s.game.phase !== 'finished');
  const [color, setColor] = useState<PlayerColor>('red'),
    [names, setNames] = useState(['', '', '', '']),
    [bots, setBots] = useState([false, false, false, false]);
  function begin() {
    startMatch({
      ...options,
      mode,
      playerCount: options.maxPlayers as 2 | 3 | 4,
      humanColor: color,
      playerNames: vsComputer ? [] : names,
      ...(vsComputer ? { humanName } : { bots }),
    });
    onClose();
    router.push('/game/offline');
  }
  return (
    <Sheet
      title={vsComputer ? 'Play vs. computer' : 'Pass & play'}
      compact
      onClose={onClose}
      footer={
        <>
          {hasSavedMatch && (
            <Label size={13} color={t.soft}>
              Starting a new match replaces your saved offline match.
            </Label>
          )}
          <Btn title="Start match" variant="primary" size="large" onPress={begin} />
        </>
      }
    >
      {vsComputer && fields}
      {playersField}
      <View style={[styles.lineup, { borderTopColor: t.divider }]}>
        <Label bold size={14} accessibilityRole="header">Player lineup</Label>
        {vsComputer ? (
          <Label size={14} color={t.soft}>
            {[humanName, ...Array.from({ length: options.maxPlayers - 1 }, (_, i) => `Bot ${i + 1}`)].join(' · ')}
          </Label>
        ) : (
          names.slice(0, options.maxPlayers).map((name, i) => (
            <View key={i} style={styles.playerRow}>
              <View style={styles.nameField}>
                <Field
                  inSheet
                  hideTitle
                  title={`Player ${i + 1} name`}
                  value={name}
                  placeholder={bots[i] ? `Bot ${i}` : `Player ${i + 1}`}
                  autoCapitalize="words"
                  maxLength={24}
                  style={styles.nameInput}
                  onChangeText={(s) => setNames((current) => current.map((n, j) => (i === j ? s : n)))}
                />
              </View>
              {i > 0 && (
                <Btn
                  compact
                  title={bots[i] ? 'Computer' : 'Human'}
                  label={`Player ${i + 1}, ${bots[i] ? 'computer. Switch to human' : 'human. Switch to computer'}`}
                  style={styles.playerType}
                  onPress={() => setBots((current) => current.map((b, j) => (i === j ? !b : b)))}
                />
              )}
            </View>
          ))
        )}
      </View>
      {!vsComputer && fields}
      <View style={row}>
        <Label bold size={14}>{colorLabel}</Label>
        <View accessibilityRole="radiogroup" accessibilityLabel={colorLabel} style={[row, styles.colors]}>
          {(Object.keys(COLOR_HEX) as PlayerColor[]).map((c) => (
            <Btn
              key={c}
              title={c === color ? '✓' : ' '}
              label={c}
              compact
              accent={COLOR_HEX[c]}
              selected={c === color}
              style={{ width: 46 }}
              onPress={() => setColor(c)}
            />
          ))}
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  colors: { gap: 4, maxWidth: '100%' },
  lineup: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8, gap: 4 },
  playerRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nameField: { flex: 1, minWidth: 0 },
  nameInput: { minHeight: 44, paddingHorizontal: 8, paddingVertical: 4, fontSize: 14 },
  playerType: { minWidth: 92 },
});
