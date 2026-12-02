import { Linking, Switch, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import Slider from '@react-native-community/slider';
import { usePrefs } from './preferences';
import { useAccount } from '../account/account-store';
import { noBlockedPlayers, toggleBlockedPlayer, useBlockedPlayers } from '../rooms/blocked-players';
import { getAppInfo } from '../../shared/app-config/app-info';
import { Btn, Card, Label, PillBadge } from '../../shared/ui/primitives';
import { Choices } from '../../shared/ui/fields';
import { Screen } from '../../shared/ui/Screen';
import { forestMid, limeBorder, row, useTheme } from '../../shared/ui/theme';
import { hapticMicroTick, hapticToggle } from '../../shared/ui/haptics';
import { useAction } from '../../shared/hooks/useAction';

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

export default function Settings() {
  const userId = useAccount((state) => state.user?.id);
  const blocked = useBlockedPlayers((state) => userId ? state.byAccount[userId] ?? noBlockedPlayers : noBlockedPlayers);
  const p = usePrefs(),
    t = useTheme(),
    a = useAction(),
    appInfo = getAppInfo(),
    privacy = process.env.EXPO_PUBLIC_PRIVACY_URL?.trim(),
    terms = process.env.EXPO_PUBLIC_TERMS_URL?.trim(),
    support = process.env.EXPO_PUBLIC_SUPPORT_URL?.trim();

  const openSupport = () =>
    a.run(async () => {
      if (!support) return;
      const url = support.startsWith('mailto:')
        ? `${support}${support.includes('?') ? '&' : '?'}subject=${encodeURIComponent(
            `Dicey Support (${appInfo.summary} · ${appInfo.platform})`,
          )}`
        : support;
      await Linking.openURL(url);
    });

  return (
    <Screen title="Settings">
      <Card>
        <Label bold size={17}>
          Appearance
        </Label>
        <Choices
          compact
          title="Theme"
          values={['System', 'Light', 'Dark'] as const}
          value={p.theme}
          onPick={(theme) => usePrefs.setState({ theme })}
        />
      </Card>

      <Card>
        <Label bold size={17}>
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
            <Label size={15} style={{ flex: 1 }}>
              {TOGGLE_LABELS[k]}
            </Label>
            <Switch
              accessibilityLabel={TOGGLE_LABELS[k]}
              value={p[k]}
              trackColor={{ false: t.divider, true: limeBorder }}
              thumbColor={p[k] ? forestMid : t.surface}
              onValueChange={(v) => {
                usePrefs.setState({ [k]: v });
                hapticToggle(v);
              }}
            />
          </View>
        ))}
      </Card>

      <Card>
        <Label bold size={17}>
          Volume Mixer
        </Label>
        {(['sfxVolume', 'musicVolume', 'voiceVolume'] as const).map((k) => (
          <View key={k} style={{ gap: 2 }}>
            <View style={[row, { justifyContent: 'space-between' }]}>
              <Label bold size={13.5} color={t.soft}>
                {SLIDER_LABELS[k]}
              </Label>
              <PillBadge text={`${Math.round(p[k] * 100)}%`} />
            </View>
            <Slider
              accessibilityLabel={SLIDER_LABELS[k]}
              minimumValue={0}
              maximumValue={1}
              step={0.05}
              value={p[k]}
              onValueChange={(v) => {
                if (v !== p[k]) {
                  usePrefs.setState({ [k]: v });
                  hapticMicroTick();
                }
              }}
              minimumTrackTintColor={forestMid}
              maximumTrackTintColor={t.divider}
              thumbTintColor={limeBorder}
            />
          </View>
        ))}
      </Card>

      <Card>
        <Label bold size={17}>
          About & Support
        </Label>
        <View style={[row, { justifyContent: 'space-between', flexWrap: 'nowrap' }]}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Label size={15}>App version</Label>
            <Label size={13} color={t.soft}>
              {appInfo.summary}
            </Label>
          </View>
          <Btn
            compact
            title="Copy info"
            onPress={() =>
              a.run(async () => {
                await Clipboard.setStringAsync(`Dicey ${appInfo.summary} · ${appInfo.platform}`);
                a.setMessage('App version copied.');
              })
            }
          />
        </View>
        {!!userId && blocked.length > 0 && (
        <Card>
          <Label bold size={17}>Blocked players</Label>
          <Label size={13}>Blocked players’ chat and voice are hidden on this device.</Label>
          {blocked.map((player) => (
            <View key={player.id} style={row}>
              <Label style={{ flex: 1 }}>{player.name}</Label>
              <Btn compact title="Unblock" label={`Unblock ${player.name}`} onPress={() => toggleBlockedPlayer(userId, player)} />
            </View>
          ))}
        </Card>
      )}
      {(privacy || terms || support) && (
          <View style={[row, { paddingTop: 6, borderTopWidth: 1, borderTopColor: t.divider }]}>
            {support && <Btn compact title="Contact support" onPress={openSupport} />}
            {privacy && (
              <Btn compact title="Privacy policy" onPress={() => a.run(() => Linking.openURL(privacy))} />
            )}
            {terms && (
              <Btn compact title="Terms of service" onPress={() => a.run(() => Linking.openURL(terms))} />
            )}
          </View>
        )}
      </Card>

      <Label size={13} color={t.soft} style={{ textAlign: 'center', marginTop: 4 }}>
        Dicey is a free board game. No real-money wagering.
      </Label>
      {!!a.message && (
        <Label size={14} accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
          {a.message}
        </Label>
      )}
    </Screen>
  );
}
