import { useLocalSearchParams } from 'expo-router';
import { SignedIn } from '../account/AuthScreen';
import { cleanCode, joinRoomFromInvite } from './room-links';
import { Btn, Card, Label } from '../../shared/ui/primitives';
import { Screen } from '../../shared/ui/Screen';
import { lime } from '../../shared/ui/theme';
import { useAction } from '../../shared/hooks/useAction';
function Join() {
  const { code, inviteId } = useLocalSearchParams<{ code: string; inviteId?: string }>(),
    value = cleanCode(code ?? ''),
    a = useAction();
  return (
    <Screen title="Room invitation" center>
      <Card>
        <Label mono size={27}>
          {value}
        </Label>
        <Btn
          title={a.busy ? 'Joining…' : 'Join room'}
          accent={lime}
          disabled={a.busy || value.length !== 6}
          onPress={() => a.run(() => joinRoomFromInvite(value, inviteId))}
        />
        {!!a.message && <Label accessibilityLiveRegion="polite">{a.message}</Label>}
      </Card>
    </Screen>
  );
}
export default function JoinRoute() {
  return (
    <SignedIn>
      <Join />
    </SignedIn>
  );
}
