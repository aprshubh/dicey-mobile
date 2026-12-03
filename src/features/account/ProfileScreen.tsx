import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { openSettingsFrom } from '../settings/settings-morph';
import { authApi } from './api';
import { roomsApi } from '../rooms/api';
import { rememberRoom } from '../rooms/active-room';
import { clearBlockedPlayers } from '../rooms/blocked-players';
import { SignedIn } from './AuthScreen';
import { useAccount } from './account-store';
import type { UserMatchStats } from '../../shared/domain/types';
import { AvatarCircle, Btn, Card, IconButton, Label, StatTile } from '../../shared/ui/primitives';
import { Field, type FieldHandle } from '../../shared/ui/fields';
import { ErrorState, StatusBanner } from '../../shared/ui/FeedbackStates';
import { Screen } from '../../shared/ui/Screen';
import { Sheet } from '../../shared/ui/Sheet';
import { VectorIcon } from '../../shared/ui/skia/VectorIcons';
import { lime, row, useTheme } from '../../shared/ui/theme';
import { useAction } from '../../shared/hooks/useAction';

function Profile() {
  const t = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const splitFields = width >= 320 && fontScale <= 1.25;
  const usernameRef = useRef<FieldHandle>(null);
  const newPasswordRef = useRef<FieldHandle>(null);
  const settingsBtnRef = useRef<ComponentRef<typeof View>>(null);
  const user = useAccount((s) => s.user)!,
    [name, setName] = useState(user.name),
    [username, setUsername] = useState(user.username ?? ''),
    [password, setPassword] = useState(''),
    [next, setNext] = useState(''),
    [editingPassword, setEditingPassword] = useState(false),
    [deleting, setDeleting] = useState(false),
    [codeSent, setCodeSent] = useState(false),
    [otp, setOtp] = useState(''),
    [stats, setStats] = useState<UserMatchStats | null>(null),
    [statsError, setStatsError] = useState(false),
    a = useAction(),
    passwordAction = useAction(),
    deleteAction = useAction();

  useEffect(() => {
    let live = true;
    void roomsApi
      .getUserStats()
      .then((v) => {
        if (live) setStats(v);
      })
      .catch(() => {
        if (live) setStatsError(true);
      });
    return () => {
      live = false;
    };
  }, []);

  const closePassword = () => {
    setEditingPassword(false);
    setPassword('');
    setNext('');
    passwordAction.setMessage('');
  };

  return (
    <Screen
      title="Profile"
      back={false}
      headerAction={
        <View ref={settingsBtnRef} collapsable={false}>
          <IconButton
            accessibilityLabel="Settings"
            variant="surface"
            size={40}
            onPress={() => openSettingsFrom(settingsBtnRef)}
          >
            <VectorIcon name="settings" size={19} color={t.ink} />
          </IconButton>
        </View>
      }
    >
      {/* Hero Profile Card */}
      <Card>
        <View style={[row, { gap: 12, flexWrap: 'nowrap' }]}>
          <AvatarCircle name={user.name} size={52} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Label bold size={20} numberOfLines={1}>
              {user.name}
            </Label>
            <Label size={13.5} color={t.soft} numberOfLines={1}>
              {user.username ? `@${user.username} · ` : ''}
              {user.email}
            </Label>
          </View>
        </View>

        <View style={[row, { gap: 8 }]}>
          <StatTile label="Played" value={stats ? stats.gamesPlayed : '—'} tone="peach" />
          <StatTile label="Wins" value={stats ? stats.wins : '—'} tone="mint" />
          <StatTile
            label="Win rate"
            value={stats ? `${Math.round(stats.winRate)}%` : '—'}
            tone="sky"
          />
        </View>
        {statsError && !stats && (
          <Label size={12.5} color={t.soft}>
            Stats unavailable
          </Label>
        )}
      </Card>

      {/* Edit Profile Card */}
      <Card>
        <Label bold size={17.5} accessibilityRole="header">
          Edit profile
        </Label>
        <View style={{ gap: 10, flexDirection: splitFields ? 'row' : 'column' }}>
          <View style={splitFields ? { flex: 1 } : undefined}>
            <Field
              title="Name"
              value={name}
              onChangeText={setName}
              maxLength={40}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => usernameRef.current?.focus()}
            />
          </View>
          <View style={splitFields ? { flex: 1 } : undefined}>
            <Field
              ref={usernameRef}
              title="Username"
              value={username}
              onChangeText={setUsername}
              maxLength={20}
              autoComplete="username"
              textContentType="username"
              returnKeyType="done"
            />
          </View>
        </View>
        <Btn
          accent={lime}
          loading={a.busy}
          title={a.busy ? 'Saving…' : 'Save profile'}
          style={{ alignSelf: 'flex-start' }}
          disabled={a.busy}
          onPress={() =>
            a.run(async () => {
              const updated = await authApi.updateProfile({
                name: name.trim(),
                ...(username.trim() ? { username: username.trim() } : {}),
              });
              useAccount.setState({ user: updated });
              a.setMessage('Profile saved.');
            })
          }
        />
        {!!a.message && (
          <StatusBanner
            tone={a.message.includes('saved') || a.message.includes('updated') ? 'success' : 'danger'}
            message={a.message}
          />
        )}
      </Card>

      {/* Account Actions Card */}
      <Card>
        <Label bold size={17.5} accessibilityRole="header">
          Account
        </Label>
        <View style={row}>
          <Btn
            title="Change password"
            compact
            disabled={a.busy}
            onPress={() => {
              a.setMessage('');
              setEditingPassword(true);
            }}
          />
          <Btn
            title="Sign out"
            compact
            disabled={a.busy || passwordAction.busy}
            onPress={() =>
              a.run(async () => {
                try {
                  await authApi.logout();
                } finally {
                  useAccount.setState({ user: null, friends: null });
                  router.replace('/');
                }
              })
            }
          />
          <Btn
            title="Delete account"
            variant="destructive"
            compact
            disabled={a.busy || passwordAction.busy}
            onPress={() => {
              setOtp('');
              setCodeSent(false);
              deleteAction.setMessage('');
              setDeleting(true);
            }}
          />
        </View>
      </Card>

      {deleting && (
        <Sheet
          title="Delete account"
          compact
          dismissible={!deleteAction.busy}
          onClose={() => setDeleting(false)}
        >
          <Label>
            Account deletion is permanent and cannot be undone. Your profile, credentials, friends
            list, match stats, and local room data will be deleted. Moderation reports may be
            retained up to 90 days for safety compliance. Confirm with the code sent to your email.
          </Label>
          <Btn
            title={codeSent ? 'Resend email code' : 'Send email code'}
            loading={deleteAction.busy && !codeSent}
            disabled={deleteAction.busy}
            onPress={() => deleteAction.run(async () => {
              const result = await authApi.requestDeleteAccountOtp();
              setCodeSent(true);
              deleteAction.setMessage(result.message);
            })}
          />
          {codeSent && (
            <>
              <Field
                inSheet
                title="6-digit email code"
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                maxLength={6}
                value={otp}
                onChangeText={(value) => setOtp(value.replace(/\D/g, ''))}
              />
              <Btn
                danger
                loading={deleteAction.busy}
                title="Permanently delete account"
                disabled={deleteAction.busy || !/^\d{6}$/.test(otp)}
                onPress={() => deleteAction.run(async () => {
                  await authApi.confirmDeleteAccount(otp);
                  rememberRoom(user.id, null);
                  clearBlockedPlayers(user.id);
                  router.replace('/');
                })}
              />
            </>
          )}
          {!!deleteAction.message && <StatusBanner tone="info" message={deleteAction.message} />}
        </Sheet>
      )}

      {editingPassword && (
        <Sheet
          title="Change password"
          compact
          dismissible={!passwordAction.busy}
          onClose={closePassword}
          footer={
            <>
              {!!passwordAction.message && (
                <ErrorState message={passwordAction.message} />
              )}
              <Btn
                title={passwordAction.busy ? 'Updating…' : 'Update password'}
                loading={passwordAction.busy}
                accent={lime}
                disabled={passwordAction.busy || !password || !next}
                onPress={() =>
                  passwordAction.run(async () => {
                    await authApi.changePassword(password, next);
                    closePassword();
                    a.setMessage('Password updated.');
                  })
                }
              />
            </>
          }
        >
          <Field
            inSheet
            title="Current password"
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => newPasswordRef.current?.focus()}
            value={password}
            onChangeText={setPassword}
          />
          <Field
            ref={newPasswordRef}
            inSheet
            title="New password"
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            value={next}
            onChangeText={setNext}
          />
        </Sheet>
      )}
    </Screen>
  );
}

export default function ProfileRoute() {
  return (
    <SignedIn>
      <Profile />
    </SignedIn>
  );
}
