import { useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import type { BottomSheetScrollViewMethods } from '@gorhom/bottom-sheet';
import type { ChatMessage } from '../../shared/domain/types';
import { Sheet } from '../../shared/ui/Sheet';
import { Btn, Label } from '../../shared/ui/primitives';
import { Choices, Field } from '../../shared/ui/fields';
import { useAction } from '../../shared/hooks/useAction';
import { roomsApi, type RoomReportReason } from './api';
import { noBlockedPlayers, toggleBlockedPlayer, useBlockedPlayers } from './blocked-players';
import { usePrefs } from '../settings/preferences';
import { lime, useTheme } from '../../shared/ui/theme';
import { normalizeChatText } from './chat-messages';

const quickMessages = ['GG!', 'Nice roll! 🎲', 'Hurry up! ⏳', 'Oops 😅', 'Watch out! 👀', '😂'];

export function RoomChat({ roomId, players, messages, userId, connected, historyLoaded, sending, readOnly = false, draft, onDraftChange, error, onSend, onClose }: {
  roomId: string;
  players: { id: string; name: string }[];
  messages: ChatMessage[];
  userId: string;
  connected: boolean;
  historyLoaded: boolean;
  sending: boolean;
  readOnly?: boolean;
  draft: string;
  onDraftChange: (draft: string) => void;
  error: string;
  onSend: (text: string, fromDraft?: boolean) => boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const list = useRef<BottomSheetScrollViewMethods>(null);
  const nearBottom = useRef(true);
  const [showPlayers, setShowPlayers] = useState(readOnly);
  const [report, setReport] = useState<{ player: { id: string; name: string }; messageId?: string }>();
  const [reason, setReason] = useState<RoomReportReason>('harassment');
  const moderation = useAction();
  const chatPolicyAccepted = usePrefs((state) => state.chatPolicyAccepted);
  const blocked = useBlockedPlayers((state) => state.byAccount[userId] ?? noBlockedPlayers);
  const disabled = readOnly || !chatPolicyAccepted || !connected || !historyLoaded || sending;

  function send(text: string, fromDraft = false) {
    if (!disabled && onSend(text, fromDraft)) nearBottom.current = true;
  }

  return (
    <Sheet
      compact
      title="Room chat"
      onClose={onClose}
      scrollProps={{
        ref: list,
        onScroll: ({ nativeEvent: { contentSize, contentOffset, layoutMeasurement } }) => {
          nearBottom.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 80;
        },
        onContentSizeChange: () => {
          if (nearBottom.current && !report && !showPlayers) list.current?.scrollToEnd({ animated: false });
        },
      }}
      footer={
        readOnly ? (
          <Label size={13} color={theme.soft}>
            Match ended · Chat is read-only. You can still review messages, report, or block players.
          </Label>
        ) : !chatPolicyAccepted ? (
          <View style={{ gap: 8 }}>
            <Label bold size={14}>
              Chat & voice guidelines
            </Label>
            <Label size={12.5} color={theme.soft}>
              Be respectful to other players. Harassment, hate speech, threats, and spam are not
              allowed. You can report messages or block players at any time.
            </Label>
            <Btn
              title="Accept chat guidelines"
              accent={lime}
              onPress={() => usePrefs.setState({ chatPolicyAccepted: true })}
            />
          </View>
        ) : (
          <>
            {(!connected || !!error) && (
              <Label size={13} accessibilityLiveRegion="polite">
                {error || 'Connecting to room chat…'}
              </Label>
            )}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 6 }}
            >
              {quickMessages.map((message) => (
                <Pressable
                  key={message}
                  accessibilityRole="button"
                  accessibilityState={{ disabled }}
                  disabled={disabled}
                  onPress={() => send(message)}
                  style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: disabled || pressed ? 0.55 : 1 })}
                >
                  <Label size={12} bold style={{ borderRadius: 14, paddingVertical: 5, paddingHorizontal: 9, backgroundColor: theme.muted }}>
                    {message}
                  </Label>
                </Pressable>
              ))}
            </ScrollView>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Field
                  inSheet
                  title="Message"
                  hideTitle
                  placeholder="Type a message"
                  value={draft}
                  maxLength={200}
                  returnKeyType="send"
                  submitBehavior="submit"
                  onChangeText={onDraftChange}
                  onSubmitEditing={() => send(draft, true)}
                />
              </View>
              <Btn
                title={sending ? 'Sending…' : 'Send'}
                accent={lime}
                disabled={disabled || !normalizeChatText(draft)}
                onPress={() => send(draft, true)}
              />
            </View>
          </>
        )
      }
    >
      <Btn compact title={showPlayers ? 'Hide player safety' : 'Player safety'} onPress={() => setShowPlayers(!showPlayers)} />
      {showPlayers && (
        <Label size={12.5} color={theme.soft}>
          Keep chat and voice respectful. Harassment, hate speech, and spam are not allowed. Block
          hides a player immediately; reports are reviewed by our moderation team.
        </Label>
      )}
      {showPlayers && players.filter(({ id }) => id !== userId).map((player) => (
        <View key={player.id} style={{ gap: 4 }}>
          <Label bold>{player.name}</Label>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            <Btn compact title={blocked.some(({ id }) => id === player.id) ? 'Unblock' : 'Block'}
              onPress={() => toggleBlockedPlayer(userId, player)} />
            <Btn compact title="Report player" disabled={moderation.busy} onPress={() => {
              moderation.setMessage('');
              setReport({ player });
            }} />
          </View>
        </View>
      ))}
      {report && (
        <View style={{ gap: 6 }}>
          <Label bold>{report.messageId ? 'Report message from ' : 'Report '}{report.player.name}</Label>
          <Choices compact title="Reason" values={['harassment', 'hate', 'spam', 'other'] as const}
            value={reason} onPick={setReason} format={(value) => ({ harassment: 'Harassment', hate: 'Hate', spam: 'Spam', other: 'Other' })[value]} />
          <Btn compact title="Send report" disabled={moderation.busy} onPress={() => moderation.run(async () => {
            await roomsApi.reportPlayer(roomId, report.player.id, reason, report.messageId);
            setReport(undefined);
            moderation.setMessage('Report submitted.');
          })} />
          <Btn compact title="Cancel report" disabled={moderation.busy} onPress={() => {
            setReport(undefined);
            moderation.setMessage('');
          }} />
        </View>
      )}
      {!!moderation.message && <Label accessibilityLiveRegion="polite">{moderation.message}</Label>}
      {messages.length === 0 && (
        <Label color={theme.soft} accessibilityLiveRegion="polite">
          {historyLoaded || readOnly ? 'No messages yet.' : 'Loading messages…'}
        </Label>
      )}
      {messages.map((message, idx) => {
        const time = new Date(message.createdAt);
        const mine = message.senderId === userId;
        const prev = idx > 0 ? messages[idx - 1] : null;
        const grouped =
          !!prev &&
          prev.senderId === message.senderId &&
          Math.abs(time.getTime() - new Date(prev.createdAt).getTime()) < 120_000;
        const ownBg = theme.dark ? '#233118' : '#eefcc7';
        return (
          <View
            key={message.id}
            style={{
              alignSelf: mine ? 'flex-end' : 'flex-start',
              maxWidth: '88%',
              marginTop: grouped ? -5 : 0,
              paddingVertical: 4,
              paddingHorizontal: 9,
              borderRadius: 11,
              borderWidth: 1,
              borderColor: mine ? (theme.dark ? '#4d6b26' : '#9ac022') : theme.divider,
              backgroundColor: mine ? ownBg : theme.surface,
              gap: 1,
            }}
          >
            {!mine && !grouped && (
              <Label bold size={11} color={theme.soft}>
                {message.senderName}
              </Label>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 7 }}>
              <Label size={13.5} style={{ flexShrink: 1, lineHeight: 18 }}>
                {message.text}
              </Label>
              {!Number.isNaN(time.getTime()) && (
                <Label mono size={9.5} color={theme.soft} style={{ marginLeft: 'auto' }}>
                  {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Label>
              )}
            </View>
            {!mine && <Pressable accessibilityRole="button" accessibilityLabel={`Report message from ${message.senderName}`}
              style={{ minHeight: 44, justifyContent: 'center' }} disabled={moderation.busy} onPress={() => {
                moderation.setMessage('');
                setReport({ player: { id: message.senderId, name: message.senderName }, messageId: message.id });
                list.current?.scrollTo({ y: 0, animated: true });
              }}>
              <Label size={11} color={theme.soft}>Report</Label>
            </Pressable>}
          </View>
        );
      })}
    </Sheet>
  );
}
