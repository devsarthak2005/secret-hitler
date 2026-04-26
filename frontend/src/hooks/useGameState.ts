import { useGameStore } from '../store/gameStore';
import { useLobbyStore } from '../store/lobbyStore';

export function useGameState() {
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useLobbyStore((s) => s.playerId);

  const isMyTurn = (() => {
    if (!gameState || !playerId) return false;
    const phase = gameState.phase;
    if (phase === 'ELECTION_NOMINATION' || phase === 'EXECUTIVE_ACTION') {
      return gameState.currentPresidentId === playerId;
    }
    if (phase === 'LEGISLATIVE_PRESIDENT') {
      return gameState.currentPresidentId === playerId;
    }
    if (phase === 'LEGISLATIVE_CHANCELLOR') {
      return gameState.currentChancellorId === playerId;
    }
    if (phase === 'ELECTION_VOTING') {
      return !gameState.players.find((p) => p.playerId === playerId)?.hasVoted;
    }
    if (phase === 'VETO_REQUESTED') {
      return gameState.currentPresidentId === playerId;
    }
    return false;
  })();

  const myPlayer = gameState?.players.find((p) => p.playerId === playerId);
  const amPresident = gameState?.currentPresidentId === playerId;
  const amChancellor = gameState?.currentChancellorId === playerId;
  const amAlive = myPlayer?.alive ?? true;

  return {
    gameState,
    playerId,
    isMyTurn,
    myPlayer,
    amPresident,
    amChancellor,
    amAlive,
  };
}
