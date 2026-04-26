import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';

interface Props {
  roomCode: string;
  sendMessage: (dest: string, body: unknown) => void;
}

export default function PresidentHand({ roomCode, sendMessage }: Props) {
  const policyHand = useGameStore((s) => s.policyHand);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [discardingIndex, setDiscardingIndex] = useState<number | null>(null);
  const [passing, setPassing] = useState(false);

  const fanRotation = useMemo(() => [-10, 0, 10], []);
  const fanOffset = useMemo(() => [-95, 0, 95], []);

  if (!policyHand || policyHand.length === 0) {
    return (
      <div className="glass-card p-6 text-center animate-slide-up">
        <p className="text-text-secondary">Drawing policies...</p>
      </div>
    );
  }

  const handleDiscard = () => {
    if (selectedIndex === null || confirmed) return;

    setConfirmed(true);
    setDiscardingIndex(selectedIndex);

    window.setTimeout(() => setPassing(true), 360);

    window.setTimeout(() => {
      sendMessage(`/app/room/${roomCode}/discard`, { discardIndex: selectedIndex });
      useGameStore.getState().clearPolicyHand();
    }, 980);
  };

  return (
    <div className="glass-card p-6 animate-slide-up president-hand-panel">
      <div className="text-center mb-4">
        <h3 className="text-lg font-semibold" style={{ fontFamily: 'Cinzel, serif' }}>
          🎩 President's Hand
        </h3>
        <p className="text-text-secondary text-sm">Select ONE policy to <span className="text-danger font-medium">discard</span>. The other two go to the Chancellor.</p>
      </div>

      <div className="deck-origin" aria-hidden="true">
        <span className="deck-label">DECK</span>
      </div>

      <div className="policy-hand-stage mb-4">
        {policyHand.map((policy, idx) => (
          <motion.div
            key={idx}
            className={`policy-card cinematic-policy-card ${policy.toLowerCase()} policy-hover-${policy.toLowerCase()} ${selectedIndex === idx ? 'selected' : ''} ${discardingIndex === idx ? 'discarding' : ''} ${passing && discardingIndex !== idx ? 'passing' : ''}`}
            onClick={() => !confirmed && setSelectedIndex(idx)}
            initial={{ opacity: 0, x: 240, y: -170, rotate: -14, scale: 0.82 }}
            animate={
              discardingIndex === idx
                ? {
                    opacity: 0,
                    x: idx === 0 ? -520 : 520,
                    y: -72,
                    rotate: idx === 0 ? -46 : 46,
                    scale: 0.94,
                  }
                : passing
                  ? {
                      opacity: 0.92,
                      x: 160 + (idx === 0 ? -16 : idx === 1 ? 0 : 16),
                      y: -18,
                      rotate: 0,
                      scale: 0.95,
                    }
                  : {
                      opacity: 1,
                      x: fanOffset[idx] ?? 0,
                      y: idx === 1 ? -8 : 0,
                      rotate: fanRotation[idx] ?? 0,
                      scale: selectedIndex === idx ? 1.06 : 1,
                    }
            }
            transition={{
              duration: discardingIndex === idx ? 0.55 : 0.55,
              delay: discardingIndex === null ? idx * 0.16 : 0,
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
              <div className="absolute inset-0 bg-red-500/20 rounded-xl flex items-center justify-center">
                <span className="text-xl">🗑️</span>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      <button
        className="btn-danger w-full text-center"
        onClick={handleDiscard}
        disabled={selectedIndex === null || confirmed}
      >
        {confirmed ? 'Discarding...' : selectedIndex !== null ? `Discard ${policyHand[selectedIndex]} Policy` : 'Select a policy to discard'}
      </button>
    </div>
  );
}
