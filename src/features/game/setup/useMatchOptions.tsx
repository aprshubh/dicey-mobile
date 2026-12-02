import { useState } from 'react';
import { Choices } from '../../../shared/ui/fields';
import { Label } from '../../../shared/ui/primitives';
import { usePrefs } from '../../settings/preferences';
import { gameName } from '../game-name';
import type { GameType, SnlEntryRule, TokensToWin } from '../../../shared/domain/types';

export function useMatchOptions({ compact = false }: { compact?: boolean } = {}) {
  const preferred = usePrefs((s) => s.gameType);
  const [game, setGame] = useState<GameType>(preferred),
    [count, setCount] = useState<2 | 3 | 4>(2),
    [team, setTeam] = useState(false),
    [win, setWin] = useState<TokensToWin>(4),
    [entry, setEntry] = useState<SnlEntryRule>('classic');
  const teamMode = game === 'ludo' && team;
  const options = {
    gameType: game,
    maxPlayers: teamMode ? 4 : count,
    teamMode,
    tokensToWin: game === 'ludo' ? win : (1 as const),
    snlEntryRule: entry,
  };
  const fields = (
    <>
      <Choices
        compact={compact}
        title="Game"
        values={['ludo', 'snakes_and_ladders'] as const}
        value={game}
        onPick={setGame}
        format={gameName}
      />
      {game === 'ludo' ? (
        <>
          <Choices
            compact={compact}
            title="Match format"
            values={['Solo', '2v2 Teams']}
            value={team ? '2v2 Teams' : 'Solo'}
            onPick={(v) => setTeam(v === '2v2 Teams')}
          />
          <Choices
            compact={compact}
            title="Win rule"
            values={[4, 1] as const}
            value={win}
            onPick={setWin}
            format={(v) => (v === 4 ? 'Classic · 4 tokens' : 'Quick · 1 token')}
          />
        </>
      ) : (
        <Choices
          compact={compact}
          title="Entry rule"
          values={['classic', 'open_on_six'] as const}
          value={entry}
          onPick={setEntry}
          format={(v) => (v === 'classic' ? 'Classic' : 'Open on Six')}
        />
      )}
    </>
  );
  const playersField = teamMode ? (
    <Label mono size={13}>4 PLAYERS · OPPOSITE COLORS ARE TEAMMATES</Label>
  ) : (
    <Choices compact={compact} title="Players" values={[2, 3, 4] as const} value={count} onPick={setCount} />
  );
  return { options, fields, playersField };
}
