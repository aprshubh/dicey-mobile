import { router } from 'expo-router';
import { AuthScreen } from './AuthScreen';
export default function Auth() {
  return (
    <AuthScreen onSuccess={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
  );
}
