import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import {
  chooseBotMove,
  getOfflineLegalTokenIds,
  moveOfflineToken,
  rollOfflineDice,
} from '../game/ludo/offlineLudo';
import { rollOfflineSnlDice } from '../game/snakes-and-ladders/offlineSnl';
import { useMatch, startMatch } from './match-store';
import { Table } from '../game/table/Table';
import { useLeave } from '../game/useLeave';
import { Btn } from '../../shared/ui/primitives';
import { Screen } from '../../shared/ui/Screen';
export default function Offline() {
  const { game, config } = useMatch(),
    [notice, setNotice] = useState('');
  const [settledRevision, setSettledRevision] = useState<number>();
  const { confirm: leave, dialog: leaveDialog } = useLeave(() => {
    useMatch.setState({ game: null, config: null });
    router.replace('/');
  });
  function roll() {
    const state = useMatch.getState().game;
    if (!state || state.phase !== 'awaiting_roll') return;
    if (state.gameType === 'snakes_and_ladders') {
      const result = rollOfflineSnlDice(state);
      setNotice(result.banner ?? '');
      useMatch.setState({ game: result.state });
    } else {
      const result = rollOfflineDice(state);
      setNotice(
        result.threeSixesForfeit
          ? 'Three sixes! Turn forfeited.'
          : result.noLegalMoves
            ? 'No legal moves.'
            : '',
      );
      useMatch.setState({ game: result.state });
    }
  }
  function move(id: string) {
    const state = useMatch.getState().game;
    if (!state) return;
    const r = moveOfflineToken(state, id);
    setNotice(
      r.captured
        ? 'Captured! Bonus roll.'
        : r.finishedToken
          ? 'Home! Bonus roll.'
          : r.extraTurn
            ? 'Bonus roll!'
            : '',
    );
    useMatch.setState({ game: r.state });
  }
  useEffect(() => {
    if (!game || game.phase === 'finished' || game.revision !== settledRevision) return;
    const bot = game.players[game.currentPlayerIndex].isBot;
    const legal =
      game.phase === 'awaiting_move' ? getOfflineLegalTokenIds(game, game.diceValue ?? 0) : [];
    if (!bot && legal.length !== 1) return;
    const timer = setTimeout(
      () => {
        if (game !== useMatch.getState().game) return;
        if (game.phase === 'awaiting_roll') roll();
        else {
          const id = bot ? chooseBotMove(game) : legal[0];
          if (id) move(id);
        }
      },
      game.phase === 'awaiting_move' ? 120 : 450,
    );
    return () => clearTimeout(timer);
  }, [game, settledRevision]);
  if (!game || !config)
    return (
      <Screen title="Offline match">
        <Btn title="Choose a game" onPress={() => router.replace('/')} />
      </Screen>
    );
  return (
    <>
      <Table
        key={game.id}
        game={game}
        notice={notice}
        mine={!game.players[game.currentPlayerIndex].isBot}
        perspective={config.mode === 'vs-computer' ? config.humanColor : 'blue'}
        onRoll={roll}
        onMove={move}
        onBoardSettled={setSettledRevision}
        onLeave={leave}
        onRematch={() => {
          setNotice('');
          startMatch(config);
        }}
      />
      {leaveDialog}
    </>
  );
}
