import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import type { VoteResult, Player } from '../../types/game';

interface Props {
  result: VoteResult;
  players: Player[];
  onDismiss: () => void;
}

export default function VoteResults({ result, players, onDismiss }: Props) {
  const getPlayerName = (id: string) => players.find((p) => p.playerId === id)?.name ?? id;
  const [failedFlash, setFailedFlash] = useState(false);

  const voteEntries = useMemo(() => Object.entries(result.votes), [result.votes]);

  useEffect(() => {
    document.body.classList.add('camera-shake-active');
    const shakeEnd = window.setTimeout(() => document.body.classList.remove('camera-shake-active'), 720);

    if (result.passed) {
      const colors = ['#f8d27a', '#d4a843', '#ffe9b3'];
      const rain = window.setInterval(() => {
        confetti({
          particleCount: 40,
          spread: 78,
          startVelocity: 40,
          gravity: 1.18,
          scalar: 0.95,
          origin: { x: Math.random(), y: 0 },
          colors,
        });
      }, 220);

      const end = window.setTimeout(() => window.clearInterval(rain), 1200);

      return () => {
        window.clearInterval(rain);
        window.clearTimeout(end);
        window.clearTimeout(shakeEnd);
        document.body.classList.remove('camera-shake-active');
      };
    }

    setFailedFlash(true);
    window.dispatchEvent(new CustomEvent('election-failed'));

    try {
      const Ctx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(1120, ctx.currentTime);
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.085);
      }
    } catch {
      // Audio feedback is best-effort and should never block gameplay.
    }

    const flashEnd = window.setTimeout(() => setFailedFlash(false), 340);

    return () => {
      window.clearTimeout(shakeEnd);
      window.clearTimeout(flashEnd);
      document.body.classList.remove('camera-shake-active');
    };
  }, [result.passed]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm vote-reveal-overlay"
         onClick={onDismiss}>
      {failedFlash && <div className="failed-election-flash" aria-hidden="true" />}

      <div className="glass-card-strong p-6 max-w-md w-full mx-4 animate-slide-up" onClick={(e) => e.stopPropagation()}>
        {/* Result Banner */}
        <div className={`text-center mb-4 p-4 rounded-xl ${
          result.passed ? 'bg-success/10 border border-success/30' : 'bg-danger/10 border border-danger/30'
        }`}>
          <h2 className={`text-2xl font-black ${result.passed ? 'text-success' : 'text-danger'}`}
              style={{ fontFamily: 'Cinzel, serif' }}>
            {result.passed ? 'ELECTION PASSED!' : 'ELECTION FAILED!'}
          </h2>
          <p className="text-text-secondary text-sm mt-1">
            {result.jaCount} Ja / {result.neinCount} Nein
          </p>
        </div>

        {/* Individual Votes */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          {voteEntries.map(([playerId, vote], index) => (
            <motion.div
              key={playerId}
              className="vote-flip-wrap"
              initial={{ rotateY: 0 }}
              animate={{ rotateY: 180 }}
              transition={{ delay: index * 0.1, duration: 0.5 }}
              style={{ transformStyle: 'preserve-3d' }}
            >
              <div className="vote-flip-face vote-flip-front">🗳️</div>
              <div className={`vote-flip-face vote-flip-back ${vote === 'JA' ? 'ja' : 'nein'}`}>
                <span className="font-medium truncate">{getPlayerName(playerId)}</span>
                <span className={`font-bold ${vote === 'JA' ? 'text-success' : 'text-danger'}`}>{vote}</span>
              </div>
            </motion.div>
          ))}
        </div>

        <button onClick={onDismiss} className="btn-secondary w-full text-center text-sm">
          Dismiss
        </button>
      </div>
    </div>
  );
}
