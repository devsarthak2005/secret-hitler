import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useLobbyStore } from '../store/lobbyStore';
import { useGameStore } from '../store/gameStore';
import { useWebSocket } from '../hooks/useWebSocket';
import GameBoard from '../components/Board/GameBoard';
import RoleRevealModal from '../components/RoleCard/RoleRevealModal';
import VotingPanel from '../components/Voting/VotingPanel';
import VoteResults from '../components/Voting/VoteResults';
import PresidentHand from '../components/PolicyHand/PresidentHand';
import ChancellorHand from '../components/PolicyHand/ChancellorHand';
import ExecutivePanel from '../components/Executive/ExecutivePanel';
import ChatPanel from '../components/Chat/ChatPanel';
import GameLog from '../components/GameLog/GameLog';
import GameOverScreen from '../components/Board/GameOverScreen';

export default function GamePage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const playerId = useLobbyStore((s) => s.playerId);
  const gameState = useGameStore((s) => s.gameState);
  const roleReveal = useGameStore((s) => s.roleReveal);
  const roleAcknowledged = useGameStore((s) => s.roleAcknowledged);
  const voteResult = useGameStore((s) => s.voteResult);
  const { sendMessage } = useWebSocket(code ?? null);

  useEffect(() => {
    if (!playerId || !code) {
      navigate('/');
    }
  }, [playerId, code, navigate]);

  useEffect(() => {
    const isExecutionPhase =
      gameState?.phase === 'EXECUTIVE_ACTION' && gameState.pendingExecutiveAction === 'EXECUTION';

    if (isExecutionPhase) {
      document.body.classList.add('execution-cursor-active');
    } else {
      document.body.classList.remove('execution-cursor-active');
    }

    return () => {
      document.body.classList.remove('execution-cursor-active');
    };
  }, [gameState?.phase, gameState?.pendingExecutiveAction]);

  if (!gameState || !playerId) {
    return (
      <div className="min-h-screen bg-gradient-animated flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <div className="text-4xl mb-4 animate-float">🎮</div>
          <p className="text-text-secondary">Connecting to game...</p>
        </div>
      </div>
    );
  }

  const phase = gameState.phase;
  const amPresident = gameState.currentPresidentId === playerId;
  const amChancellor = gameState.currentChancellorId === playerId;

  return (
    <div className="min-h-screen bg-gradient-animated flex flex-col">
      {/* Role reveal modal */}
      {roleReveal && !roleAcknowledged && (
        <RoleRevealModal
          reveal={roleReveal}
          onAcknowledge={() => {
            useGameStore.getState().acknowledgeRole();
            sendMessage(`/app/room/${code}/ready-to-play`, { playerId });
          }}
        />
      )}

      {/* Vote results overlay */}
      {voteResult && (
        <VoteResults
          result={voteResult}
          players={gameState.players}
          onDismiss={() => useGameStore.getState().clearVoteResult()}
        />
      )}

      {/* Game over */}
      {phase === 'GAME_OVER' && <GameOverScreen />}

      {/* Main Layout */}
      <div className="flex-1 flex flex-col lg:flex-row gap-2 p-2 lg:p-4">
        {/* Left: Game Board (main area) */}
        <div className="flex-1 flex flex-col gap-2 min-w-0">
          {/* Phase Banner */}
          <div className="glass-card px-4 py-2 flex items-center justify-between">
            <AnimatePresence mode="wait">
              <motion.div
                key={phase}
                className="phase-title-card"
                initial={{ y: -42, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -22, opacity: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                <PhaseIndicator phase={phase} />
              </motion.div>
            </AnimatePresence>
            <div className="flex items-center gap-4 text-sm text-text-secondary">
              <span>📦 Deck: {gameState.deckSize}</span>
              <span>🗑️ Discard: {gameState.discardSize}</span>
              {gameState.vetoUnlocked && <span className="text-warning">⚡ Veto Active</span>}
            </div>
          </div>

          {/* Game Board */}
          <GameBoard
            gameState={gameState}
            playerId={playerId}
            sendMessage={sendMessage}
            roomCode={code!}
          />

          {/* Action Panel */}
          <div className="min-h-[200px]">
            {phase === 'ELECTION_VOTING' && (
              <VotingPanel roomCode={code!} sendMessage={sendMessage} />
            )}
            {phase === 'LEGISLATIVE_PRESIDENT' && amPresident && (
              <PresidentHand roomCode={code!} sendMessage={sendMessage} />
            )}
            {(phase === 'LEGISLATIVE_CHANCELLOR' || phase === 'VETO_REQUESTED') && amChancellor && (
              <ChancellorHand
                roomCode={code!}
                sendMessage={sendMessage}
                vetoUnlocked={gameState.vetoUnlocked}
                phase={phase}
              />
            )}
            {phase === 'VETO_REQUESTED' && amPresident && (
              <div className="glass-card p-6 text-center animate-slide-up">
                <h3 className="text-lg font-semibold mb-3" style={{ fontFamily: 'Cinzel, serif' }}>
                  Chancellor requests a VETO!
                </h3>
                <p className="text-text-secondary mb-4">Do you approve discarding all policies?</p>
                <div className="flex gap-3 justify-center">
                  <button
                    className="btn-liberal"
                    onClick={() => sendMessage(`/app/room/${code}/veto-response`, { approve: true })}
                  >
                    ✓ Approve Veto
                  </button>
                  <button
                    className="btn-fascist"
                    onClick={() => sendMessage(`/app/room/${code}/veto-response`, { approve: false })}
                  >
                    ✕ Reject Veto
                  </button>
                </div>
              </div>
            )}
            {phase === 'EXECUTIVE_ACTION' && amPresident && (
              <ExecutivePanel
                gameState={gameState}
                roomCode={code!}
                sendMessage={sendMessage}
              />
            )}
            {/* Waiting message for non-active players */}
            {!isActivePlayer(phase, playerId, gameState) && phase !== 'GAME_OVER' && phase !== 'NIGHT' && (
              <div className="glass-card p-6 text-center">
                <WaitingMessage phase={phase} gameState={gameState} />
              </div>
            )}
          </div>
        </div>

        {/* Right sidebar: Chat + Game Log */}
        <div className="w-full lg:w-80 flex flex-col gap-2">
          <GameLog events={gameState.events} />
          <ChatPanel roomCode={code!} sendMessage={sendMessage} />
        </div>
      </div>
    </div>
  );
}

function PhaseIndicator({ phase }: { phase: string }) {
  const labels: Record<string, { text: string; icon: string }> = {
    NIGHT: { text: 'Night Phase', icon: '🌙' },
    ELECTION_NOMINATION: { text: 'Nominate Chancellor', icon: '🗳️' },
    ELECTION_VOTING: { text: 'Vote!', icon: '✋' },
    LEGISLATIVE_PRESIDENT: { text: 'President Discards', icon: '📜' },
    LEGISLATIVE_CHANCELLOR: { text: 'Chancellor Enacts', icon: '📜' },
    EXECUTIVE_ACTION: { text: 'Executive Action', icon: '⚡' },
    VETO_REQUESTED: { text: 'Veto Requested', icon: '🚫' },
    GAME_OVER: { text: 'Game Over', icon: '🏆' },
  };
  const info = labels[phase] ?? { text: phase, icon: '🎮' };

  return (
    <div className="flex items-center gap-2">
      <span className="text-xl">{info.icon}</span>
      <span className="font-semibold text-sm uppercase tracking-wider" style={{ fontFamily: 'Cinzel, serif' }}>
        {info.text}
      </span>
    </div>
  );
}

function isActivePlayer(phase: string, playerId: string, gameState: import('../types/game').GameState): boolean {
  if (phase === 'ELECTION_VOTING') {
    return !gameState.players.find((p) => p.playerId === playerId)?.hasVoted;
  }
  if (phase === 'ELECTION_NOMINATION' || phase === 'EXECUTIVE_ACTION') {
    return gameState.currentPresidentId === playerId;
  }
  if (phase === 'LEGISLATIVE_PRESIDENT') {
    return gameState.currentPresidentId === playerId;
  }
  if (phase === 'LEGISLATIVE_CHANCELLOR') {
    return gameState.currentChancellorId === playerId;
  }
  if (phase === 'VETO_REQUESTED') {
    return gameState.currentPresidentId === playerId || gameState.currentChancellorId === playerId;
  }
  return false;
}

function WaitingMessage({ phase, gameState }: { phase: string; gameState: import('../types/game').GameState }) {
  const president = gameState.players.find((p) => p.playerId === gameState.currentPresidentId);
  const chancellor = gameState.players.find((p) => p.playerId === gameState.currentChancellorId);
  const nominee = gameState.players.find((p) => p.playerId === gameState.chancellorNomineeId);

  const messages: Record<string, string> = {
    ELECTION_NOMINATION: `Waiting for President ${president?.name ?? '?'} to nominate a Chancellor...`,
    ELECTION_VOTING: 'Cast your vote!',
    LEGISLATIVE_PRESIDENT: `President ${president?.name ?? '?'} is reviewing policies...`,
    LEGISLATIVE_CHANCELLOR: `Chancellor ${chancellor?.name ?? nominee?.name ?? '?'} is enacting a policy...`,
    EXECUTIVE_ACTION: `President ${president?.name ?? '?'} is performing an executive action...`,
    VETO_REQUESTED: 'A veto has been requested...',
  };

  return (
    <div className="animate-fade-in">
      <p className="text-text-secondary text-sm">{messages[phase] ?? 'Waiting...'}</p>
      <div className="flex justify-center mt-3">
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2 h-2 rounded-full bg-gold/60"
              style={{ animation: `float 1.5s ease-in-out ${i * 0.2}s infinite` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
