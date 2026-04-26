import { useState } from 'react';
import { motion } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';

interface Props {
  roomCode: string;
  sendMessage: (dest: string, body: unknown) => void;
  vetoUnlocked: boolean;
  phase: string;
}

export default function ChancellorHand({ roomCode, sendMessage, vetoUnlocked, phase }: Props) {
  const policyHand = useGameStore((s) => s.policyHand);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [enactingIndex, setEnactingIndex] = useState<number | null>(null);
  const [thunk, setThunk] = useState(false);

  if (!policyHand || policyHand.length === 0) {
    return (
      <div className="glass-card p-6 text-center animate-slide-up">
        <p className="text-text-secondary">Waiting for policies from the President...</p>
      </div>
    );
  }

  if (phase === 'VETO_REQUESTED') {
    return (
      <div className="glass-card p-6 text-center animate-slide-up">
        <p className="text-warning font-medium">⏳ Veto requested — waiting for President's decision...</p>
      </div>
    );
  }

  const handleEnact = () => {
    if (selectedIndex === null || confirmed) return;

    setConfirmed(true);
    setEnactingIndex(selectedIndex);

    window.setTimeout(() => setThunk(true), 380);

    window.setTimeout(() => {
      sendMessage(`/app/room/${roomCode}/enact`, { discardIndex: selectedIndex });
      useGameStore.getState().clearPolicyHand();
    }, 940);
  };

  const handleVetoRequest = () => {
    sendMessage(`/app/room/${roomCode}/veto-request`, {});
  };

  return (
    <div className="glass-card p-6 animate-slide-up chancellor-hand-panel">
      <div className="text-center mb-4">
        <h3 className="text-lg font-semibold" style={{ fontFamily: 'Cinzel, serif' }}>
          📜 Chancellor's Hand
        </h3>
        <p className="text-text-secondary text-sm">Select ONE policy to <span className="text-success font-medium">enact</span>.</p>
      </div>

      <div className="policy-hand-stage chancellor-stage mb-4">
        {policyHand.map((policy, idx) => (
          <motion.div
            key={idx}
            className={`policy-card cinematic-policy-card ${policy.toLowerCase()} policy-hover-${policy.toLowerCase()} ${selectedIndex === idx ? 'selected' : ''}`}
            onClick={() => !confirmed && setSelectedIndex(idx)}
            initial={{ opacity: 0, x: -260, y: 12, rotate: -8, scale: 0.9 }}
            animate={
              enactingIndex === idx
                ? {
                    opacity: 1,
                    x: 310,
                    y: -250,
                    rotate: idx === 0 ? 24 : -24,
                    scale: thunk ? 0.9 : 1.14,
                  }
                : enactingIndex !== null
                  ? {
                      opacity: 0.54,
                      x: idx === 0 ? -20 : 20,
                      y: 8,
                      rotate: idx === 0 ? -5 : 5,
                      scale: 0.9,
                    }
                  : {
                      opacity: 1,
                      x: idx === 0 ? -58 : 58,
                      y: idx === 0 ? 0 : -2,
                      rotate: idx === 0 ? -6 : 6,
                      scale: selectedIndex === idx ? 1.06 : 1,
                    }
            }
            transition={{
              duration: enactingIndex === idx ? 0.7 : 0.5,
              delay: enactingIndex === null ? idx * 0.18 : 0,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{ transformOrigin: 'center bottom', position: 'absolute' }}
          >
            <div className="text-center">
              <div className="text-2xl mb-1">{policy === 'LIBERAL' ? '🕊️' : '💀'}</div>
              <div className="text-[10px] uppercase tracking-wider">{policy}</div>
            </div>

            {policy === 'FASCIST' && (
              <>
                <span className="ember ember-1" />
                <span className="ember ember-2" />
                <span className="ember ember-3" />
              </>
            )}

            {selectedIndex === idx && (
              <div className="absolute inset-0 bg-green-500/20 rounded-xl flex items-center justify-center">
                <span className="text-xl">✓</span>
              </div>
            )}
          </motion.div>
        ))}

        {thunk && (
          <motion.div
            className="thunk-impact"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1.18, opacity: 1 }}
            transition={{ duration: 0.25 }}
          >
            THUNK
          </motion.div>
        )}
      </div>

      <div className="flex gap-2">
        <button
          className="btn-primary flex-1 text-center"
          onClick={handleEnact}
          disabled={selectedIndex === null || confirmed}
        >
          {confirmed ? 'Enacting...' : selectedIndex !== null ? `Enact ${policyHand[selectedIndex]}` : 'Select a policy'}
        </button>

        {vetoUnlocked && (
          <button
            className="btn-danger"
            onClick={handleVetoRequest}
            disabled={confirmed}
          >
            🚫 Veto
          </button>
        )}
      </div>
    </div>
  );
}
