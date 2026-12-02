import React, { useEffect, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { authApi } from './api';
import { ApiError } from '../../shared/network/transport';
import { getLegalLinks } from '../../shared/app-config/legal';
import { useAccount } from './account-store';
import { Screen } from '../../shared/ui/Screen';
import { Card, Label, Btn } from '../../shared/ui/primitives';
import { Field, Choices, type FieldHandle } from '../../shared/ui/fields';
import { ErrorState, Skeleton, StatusBanner } from '../../shared/ui/FeedbackStates';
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

  const usernameRef = useRef<FieldHandle>(null);
  const emailRef = useRef<FieldHandle>(null);
  const codeRef = useRef<FieldHandle>(null);
  const passwordRef = useRef<FieldHandle>(null);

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
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => usernameRef.current?.focus()}
              value={name}
              onChangeText={setName}
            />
            <Field
              ref={usernameRef}
              title="Username (optional)"
              maxLength={20}
              autoComplete="username"
              textContentType="username"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => emailRef.current?.focus()}
              value={username}
              onChangeText={(v) => {
                setAvailability('');
                setUsername(v);
              }}
            />
            {!!availability && (
              <Label
                size={13}
                color={availability.includes('available') ? t.softGreenInk : t.danger}
                accessibilityLiveRegion="polite"
              >
                {availability}
              </Label>
            )}
          </>
        )}
        <Field
          ref={emailRef}
          title="Email"
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType={mode === 'forgot' ? 'go' : 'next'}
          submitBehavior="submit"
          onSubmitEditing={() => {
            if (mode === 'forgot') void a.run(submit);
            else if (mode === 'verify' || mode === 'reset') codeRef.current?.focus();
            else passwordRef.current?.focus();
          }}
          value={email}
          onChangeText={setEmail}
        />
        {(mode === 'verify' || mode === 'reset') && (
          <Field
            ref={codeRef}
            title="6-digit email code"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            returnKeyType={mode === 'reset' ? 'next' : 'go'}
            submitBehavior="submit"
            onSubmitEditing={() => {
              if (mode === 'reset') passwordRef.current?.focus();
              else void a.run(submit);
            }}
            maxLength={6}
            value={code}
            onChangeText={(s) => setCode(s.replace(/\D/g, ''))}
          />
        )}
        {['login', 'register', 'reset'].includes(mode) && (
          <Field
            ref={passwordRef}
            title={mode === 'reset' ? 'New password' : 'Password'}
            secureTextEntry
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            textContentType={mode === 'login' ? 'password' : 'newPassword'}
            returnKeyType="go"
            onSubmitEditing={() => void a.run(submit)}
            maxLength={72}
            value={password}
            onChangeText={setPassword}
          />
        )}
        {!!info && <StatusBanner tone="success" message={info} />}
        {!!a.message && <ErrorState message={a.message} />}
        <Btn
          accent={lime}
          loading={a.busy}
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
  const user = useAccount((s) => s.user);
  const ready = useAccount((s) => s.ready);
  if (!ready)
    return (
      <Screen>
        <Card>
          <Skeleton width="45%" height={20} />
          <Skeleton width="85%" height={14} />
          <Skeleton width="100%" height={46} radius={14} />
        </Card>
      </Screen>
    );
  return user ? <>{children}</> : <AuthScreen />;
}
