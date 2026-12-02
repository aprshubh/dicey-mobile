import React, { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { authApi } from './api';
import { ApiError } from '../../shared/network/transport';
import { getLegalLinks } from '../../shared/app-config/legal';
import { useAccount } from './account-store';
import { Screen } from '../../shared/ui/Screen';
import { Card, Label, Btn } from '../../shared/ui/primitives';
import { Field, Choices } from '../../shared/ui/fields';
import { lime, row, useTheme } from '../../shared/ui/theme';
import { useAction } from '../../shared/hooks/useAction';
const titles = {
  login: 'Sign in to Play Online',
  register: 'Create Account',
  verify: 'Verify Email',
  forgot: 'Forgot Password',
  reset: 'Reset Password',
};
export function AuthScreen({ onSuccess }: { onSuccess?: () => void }) {
  const [mode, setMode] = useState<keyof typeof titles>('login'),
    [email, setEmail] = useState(''),
    [name, setName] = useState(''),
    [username, setUsername] = useState(''),
    [password, setPassword] = useState(''),
    [code, setCode] = useState(''),
    [info, setInfo] = useState(''),
    [availability, setAvailability] = useState(''),
    [wait, setWait] = useState(0);
  const a = useAction();
  const t = useTheme();
  const { privacyUrl, termsUrl } = getLegalLinks();
  useEffect(() => {
    if (!wait) return;
    const id = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);
  useEffect(() => {
    let live = true;
    if (mode !== 'register' || username.trim().length < 3) return;
    const timer = setTimeout(() => {
      void authApi
        .checkUsername(username.trim())
        .then((r) => {
          if (live) setAvailability(r.available ? 'Username available' : 'Username already taken');
        })
        .catch(() => undefined);
    }, 350);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [username, mode]);
  function switchTo(m: keyof typeof titles) {
    setMode(m);
    setInfo('');
    a.setMessage('');
    setCode('');
    setPassword('');
  }
  async function login() {
    const result = await authApi.login(email.trim(), password);
    setPassword('');
    useAccount.setState({ user: result.user, ready: true });
    onSuccess?.();
  }
  async function submit() {
    if (!email.trim()) throw new Error('Enter your email address.');
    if ((mode === 'register' || mode === 'reset') && password.length < 8)
      throw new Error('Use at least 8 characters for your password.');
    if ((mode === 'reset' || mode === 'verify') && !/^\d{6}$/.test(code))
      throw new Error('Enter the 6-digit code from your email.');
    setInfo('');
    if (mode === 'login') {
      try {
        await login();
      } catch (e) {
        if (e instanceof ApiError && e.code === 'EMAIL_NOT_VERIFIED') setMode('verify');
        throw e;
      }
    } else if (mode === 'register') {
      const r = await authApi.register(
        name.trim(),
        email.trim(),
        password,
        username.trim() || undefined,
      );
      setMode('verify');
      setWait(r.emailSent === false ? 0 : 30);
      setInfo(
        r.emailSent === false
          ? 'Account created. Tap Resend code to request an email.'
          : 'Check your email for your verification code.',
      );
    } else if (mode === 'verify') {
      await authApi.verifyEmail(code, email.trim());
      setCode('');
      setMode('login');
      if (password) await login();
      else setInfo('Email verified. Sign in to play.');
    } else if (mode === 'forgot') {
      const r = await authApi.forgotPassword(email.trim());
      setInfo(r.message);
      setMode('reset');
      setPassword('');
    } else {
      await authApi.resetPassword(code, password, email.trim());
      switchTo('login');
      setInfo('Password updated. Sign in with your new password.');
    }
  }
  return (
    <Screen title={titles[mode]} center>
      <Card>
        {(mode === 'register' || mode === 'login') && (
          <Choices
            title="Account"
            values={['login', 'register'] as const}
            value={mode}
            onPick={switchTo}
            format={(v) => (v === 'login' ? 'Sign in' : 'Register')}
          />
        )}
        {mode === 'register' && (
          <>
            <Field
              title="Name"
              maxLength={40}
              autoCapitalize="words"
              value={name}
              onChangeText={setName}
            />
            <Field
              title="Username (optional)"
              maxLength={20}
              value={username}
              onChangeText={(v) => {
                setAvailability('');
                setUsername(v);
              }}
            />
            {!!availability && <Label size={13}>{availability}</Label>}
          </>
        )}
        <Field
          title="Email"
          keyboardType="email-address"
          autoComplete="email"
          value={email}
          onChangeText={setEmail}
        />
        {(mode === 'verify' || mode === 'reset') && (
          <Field
            title="6-digit email code"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChangeText={(s) => setCode(s.replace(/\D/g, ''))}
          />
        )}
        {['login', 'register', 'reset'].includes(mode) && (
          <Field
            title={mode === 'reset' ? 'New password' : 'Password'}
            secureTextEntry
            maxLength={72}
            value={password}
            onChangeText={setPassword}
          />
        )}
        {!!info && <Label>{info}</Label>}
        {!!a.message && <Label>{a.message}</Label>}
        <Btn
          accent={lime}
          title={a.busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : titles[mode]}
          disabled={a.busy}
          onPress={() => a.run(submit)}
        />
        {mode === 'login' && <Btn title="Forgot password?" onPress={() => switchTo('forgot')} />}
        {mode === 'verify' && (
          <Btn
            title={wait ? 'Resend in ' + wait + 's' : 'Resend code'}
            disabled={a.busy || wait > 0}
            onPress={() =>
              a.run(async () => {
                const r = await authApi.resendVerification(email.trim());
                setInfo(r.message);
                setWait(30);
              })
            }
          />
        )}
        {!['login', 'register'].includes(mode) && (
          <Btn title="Back to sign in" onPress={() => switchTo('login')} />
        )}
        {(mode === 'login' || mode === 'register') && (
          <View style={{ gap: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: t.divider }}>
            <Label size={12.5} color={t.soft}>
              {mode === 'register'
                ? 'By creating an account, you confirm you are at least 13 years old and agree to our Terms of Service and Privacy Policy.'
                : 'Review how Dicey handles your account data:'}
            </Label>
            <View style={row}>
              <Btn
                compact
                title="Privacy policy"
                onPress={() => a.run(() => Linking.openURL(privacyUrl))}
              />
              <Btn
                compact
                title="Terms of service"
                onPress={() => a.run(() => Linking.openURL(termsUrl))}
              />
            </View>
          </View>
        )}
      </Card>
    </Screen>
  );
}
export function SignedIn({ children }: { children: React.ReactNode }) {
  const { user, ready } = useAccount();
  if (!ready)
    return (
      <Screen>
        <Label>Restoring session…</Label>
      </Screen>
    );
  return user ? <>{children}</> : <AuthScreen />;
}
