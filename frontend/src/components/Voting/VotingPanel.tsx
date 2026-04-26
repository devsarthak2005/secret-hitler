import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import { useLobbyStore } from '../../store/lobbyStore';

interface Props {
  roomCode: string;
  sendMessage: (dest: string, body: unknown) => void;
}

export default function VotingPanel({ roomCode, sendMessage }: Props) {
  const playerId = useLobbyStore((s) => s.playerId);
  const gameState = useGameStore((s) => s.gameState);
  const myVote = useGameStore((s) => s.myVote);
  const setMyVote = useGameStore((s) => s.setMyVote);
  const [submittedVote, setSubmittedVote] = useState<'JA' | 'NEIN' | null>(null);

  if (!gameState || !playerId) return null;

  const myPlayer = gameState.players.find((p) => p.playerId === playerId);
  const hasVoted = myPlayer?.hasVoted || myVote !== null;
  const president = gameState.players.find((p) => p.playerId === gameState.currentPresidentId);
  const nominee = gameState.players.find((p) => p.playerId === gameState.chancellorNomineeId);

  const handleVote = (vote: 'JA' | 'NEIN') => {
    if (hasVoted) return;
    setSubmittedVote(vote);
    setMyVote(vote);
    sendMessage(`/app/room/${roomCode}/vote`, { vote });

    window.setTimeout(() => setSubmittedVote(null), 950);
  };

  return (
    <div className="glass-card p-6 animate-slide-up relative overflow-hidden voting-panel-cinematic">
      <div className="nomination-stage-wrap mb-6">
        <motion.div
          className="vote-now-banner"
          initial={{ y: -88, opacity: 0, scale: 1.12 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, type: 'spring', stiffness: 230, damping: 16 }}
        >
          Vote Now
        </motion.div>

        <div className="nomination-stage">
          <motion.div
            className="nomination-spotlight"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
          />

          <motion.div
            className="president-centerpiece"
            initial={{ x: -140, opacity: 0.2, scale: 0.84 }}
            animate={{ x: 0, opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 180, damping: 18 }}
          >
            <div className="president-avatar">
              {president?.name?.charAt(0).toUpperCase() ?? 'P'}
            </div>
            <div className="president-label">President: {president?.name}</div>
          </motion.div>

          <motion.div
            className="nominee-flip-card"
            initial={{ rotateX: -90, y: 36, opacity: 0 }}
            animate={{ rotateX: 0, y: 0, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.15, type: 'spring', stiffness: 210, damping: 14 }}
          >
            <div className="nominee-card-inner">
              <span className="nominee-title">Chancellor Nominee</span>
              <span className="nominee-name">{nominee?.name}</span>
            </div>
          </motion.div>
        </div>
      </div>

      {!hasVoted ? (
        <div className="flex gap-4 justify-center">
          <button
            id="btn-vote-ja"
            className="vote-card ja cinematic-ja"
            onClick={() => handleVote('JA')}
          >
            <span className="text-3xl vote-icon-ja">👍</span>
            <span>JA!</span>
          </button>
          <button
            id="btn-vote-nein"
            className="vote-card nein cinematic-nein"
            onClick={() => handleVote('NEIN')}
          >
            <span className="text-3xl vote-icon-nein">✕</span>
            <span>NEIN!</span>
          </button>
        </div>
      ) : (
        <div className="text-center">
          <p className="text-text-secondary mb-2">You voted <span className={`font-bold ${
            myVote === 'JA' ? 'text-success' : 'text-danger'
          }`}>{myVote}</span></p>
          <p className="text-text-muted text-sm">Waiting for all players...</p>
          <div className="flex justify-center gap-2 mt-3">
            {gameState.players
              .filter((p) => p.alive)
              .map((p) => (
                <div
                  key={p.playerId}
                  className={`w-3 h-3 rounded-full transition-all ${
                    p.hasVoted ? 'bg-success' : 'bg-text-muted/30'
                  }`}
                  title={`${p.name}: ${p.hasVoted ? 'Voted' : 'Waiting'}`}
                />
              ))}
          </div>
        </div>
      )}

      <AnimatePresence>
        {submittedVote && (
          <motion.div
            key={submittedVote}
            className="submitted-vote-card"
            initial={{ y: 0, x: 0, rotate: 0, opacity: 0 }}
            animate={{ y: 168, x: 220, rotate: submittedVote === 'JA' ? 18 : -22, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="submitted-vote-face">SECRET BALLOT</div>
            <span className="submitted-vote-thud">THUD</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
