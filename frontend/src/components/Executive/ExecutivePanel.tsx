import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import type { GameState } from '../../types/game';

interface Props {
  gameState: GameState;
  roomCode: string;
  sendMessage: (dest: string, body: unknown) => void;
}

export default function ExecutivePanel({ gameState, roomCode, sendMessage }: Props) {
  const privateMessage = useGameStore((s) => s.privateMessage);
  const action = gameState.pendingExecutiveAction;
  const [peekStarted, setPeekStarted] = useState(false);
  const [peekFlipCount, setPeekFlipCount] = useState(0);
  const [showUnclassifiedStamp, setShowUnclassifiedStamp] = useState(false);

  useEffect(() => {
    if (action !== 'POLICY_PEEK') return;
    if (!(privateMessage?.type === 'POLICY_PEEK' && privateMessage.policies)) return;

    setPeekStarted(false);
    setPeekFlipCount(0);

    const startId = window.setTimeout(() => setPeekStarted(true), 180);
    const firstFlip = window.setTimeout(() => setPeekFlipCount(1), 900);
    const secondFlip = window.setTimeout(() => setPeekFlipCount(2), 1400);
    const thirdFlip = window.setTimeout(() => setPeekFlipCount(3), 1900);

    return () => {
      window.clearTimeout(startId);
      window.clearTimeout(firstFlip);
      window.clearTimeout(secondFlip);
      window.clearTimeout(thirdFlip);
    };
  }, [action, privateMessage]);

  useEffect(() => {
    if (!(action === 'INVESTIGATE_LOYALTY' && privateMessage?.type === 'INVESTIGATE_RESULT')) return;

    setShowUnclassifiedStamp(false);
    const id = window.setTimeout(() => setShowUnclassifiedStamp(true), 950);
    return () => window.clearTimeout(id);
  }, [action, privateMessage]);

  // Policy Peek — just show the cards and dismiss
  if (action === 'POLICY_PEEK') {
    if (privateMessage?.type === 'POLICY_PEEK' && privateMessage.policies) {
      return (
        <div className="executive-overlay-frame policy-peek-overlay" role="dialog" aria-modal="true">
          <div className="policy-peek-watermark">CONFIDENTIAL — Eyes Only</div>

          <div className="policy-peek-panel glass-card-strong">
            <div className="text-center mb-4">
              <h3 className="text-lg font-semibold" style={{ fontFamily: 'Cinzel, serif' }}>
                👁️ Policy Peek
              </h3>
              <p className="text-text-secondary text-sm">Top 3 policies in the deck:</p>
            </div>

            <div className="peek-deck-origin" aria-hidden="true" />

            <div className="policy-peek-stage mb-5">
              {privateMessage.policies.map((policy, idx) => (
                <motion.div
                  key={idx}
                  className={`peek-card-wrap ${peekFlipCount > idx ? 'revealed' : ''}`}
                  initial={{ opacity: 0, y: 34, x: -10 + idx * 10, rotate: 0 }}
                  animate={
                    peekStarted
                      ? {
                          opacity: 1,
                          y: 0,
                          x: idx === 0 ? -86 : idx === 1 ? 0 : 86,
                          rotate: idx === 0 ? -10 : idx === 1 ? 0 : 10,
                        }
                      : { opacity: 0, y: 34, x: -10 + idx * 10, rotate: 0 }
                  }
                  transition={{ duration: 0.45, delay: idx * 0.15, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <div className="peek-face peek-front">TOP SECRET</div>
                  <div className={`peek-face peek-back ${policy.toLowerCase()}`}>
                    <div className="text-2xl mb-1">{policy === 'LIBERAL' ? '🕊️' : '💀'}</div>
                    <div className="text-[10px] uppercase tracking-wider">{policy}</div>
                  </div>
                </motion.div>
              ))}
            </div>

            <button
              className="btn-primary w-full text-center"
              onClick={() => {
                useGameStore.getState().clearPrivateMessage();
                sendMessage(`/app/room/${roomCode}/executive`, { action: 'POLICY_PEEK', targetPlayerId: null });
              }}
            >
              Done
            </button>
          </div>
        </div>
      );
    }
    return (
      <div className="glass-card p-6 text-center animate-slide-up">
        <p className="text-text-secondary">Loading policy peek...</p>
      </div>
    );
  }

  // Investigate Loyalty Result
  if (action === 'INVESTIGATE_LOYALTY' && privateMessage?.type === 'INVESTIGATE_RESULT') {
    return (
      <div className="executive-overlay-frame investigate-overlay" role="dialog" aria-modal="true">
        <div className="investigate-spotlight" aria-hidden="true" />

        <div className="investigate-target-card">
          <div className="magnifier-sweep" aria-hidden="true" />
          <p className="text-[10px] uppercase tracking-wider text-text-muted">Target</p>
          <p className="font-semibold mt-1 text-text-primary">{privateMessage.targetPlayerName}</p>
        </div>

        <motion.div
          className="classified-doc glass-card-strong"
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="doc-header">CLASSIFIED DOSSIER</div>
          <div className="redacted-lines" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>

          <p className="text-text-secondary mb-2 mt-3 text-sm">
            Party membership identified:
          </p>
          <p
            className={`text-3xl font-black ${privateMessage.targetParty === 'LIBERAL' ? 'text-liberal' : 'text-fascist'}`}
            style={{ fontFamily: 'Cinzel, serif' }}
          >
            {privateMessage.targetParty === 'LIBERAL' ? '🕊️' : '💀'} {privateMessage.targetParty}
          </p>

          <div className={`unclassified-stamp ${showUnclassifiedStamp ? 'visible' : ''}`}>UNCLASSIFIED</div>

          <p className="text-text-muted text-xs mt-4 italic">You may lie about this result.</p>
        </motion.div>
      </div>
    );
  }

  // Player selection instructions
  const labels: Record<string, { title: string; desc: string; icon: string; confirmText: string }> = {
    INVESTIGATE_LOYALTY: {
      title: 'Investigate Loyalty',
      desc: 'Select a player to investigate their party membership.',
      icon: '🔍',
      confirmText: 'Investigate',
    },
    SPECIAL_ELECTION: {
      title: 'Special Election',
      desc: 'Select the next Presidential Candidate.',
      icon: '🗳️',
      confirmText: 'Nominate',
    },
    EXECUTION: {
      title: 'Execution',
      desc: 'Select a player to execute. If Hitler is killed, Liberals win!',
      icon: '🔫',
      confirmText: 'Execute',
    },
  };

  const info = labels[action] ?? { title: action, desc: '', icon: '⚡', confirmText: 'Confirm' };

  return (
    <div className="glass-card p-6 animate-slide-up">
      <div className="text-center">
        <span className="text-3xl">{info.icon}</span>
        <h3 className="text-lg font-semibold mt-2" style={{ fontFamily: 'Cinzel, serif' }}>
          {info.title}
        </h3>
        <p className="text-text-secondary text-sm mt-1">{info.desc}</p>
        <p className="text-gold text-sm mt-3 font-medium">Click a player on the board to select them.</p>
      </div>
    </div>
  );
}
