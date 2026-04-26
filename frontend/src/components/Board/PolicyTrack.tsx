import { useEffect, useRef, useState } from 'react';

interface Props {
  liberalCount: number;
  fascistCount: number;
  electionTracker: number;
  playerCount: number;
}

const FASCIST_POWERS: Record<string, string[]> = {
  '5': ['', '', '', 'Peek', '🔫', '🔫'],
  '6': ['', '', '', 'Peek', '🔫', '🔫'],
  '7': ['', '', '🔍', '🗳️', '🔫', '🔫'],
  '8': ['', '', '🔍', '🗳️', '🔫', '🔫'],
  '9': ['👁️', '', '🔍', '🗳️', '🔫', '🔫'],
  '10': ['👁️', '', '🔍', '🗳️', '🔫', '🔫'],
};

export default function PolicyTrack({ liberalCount, fascistCount, electionTracker, playerCount }: Props) {
  const powers = FASCIST_POWERS[String(playerCount)] ?? FASCIST_POWERS['7'];
  const prevTrackerRef = useRef(electionTracker);
  const [tickPulse, setTickPulse] = useState(false);

  useEffect(() => {
    if (electionTracker > prevTrackerRef.current) {
      setTickPulse(true);

      try {
        const Ctx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (Ctx) {
          const ctx = new Ctx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(960, ctx.currentTime);
          gain.gain.setValueAtTime(0.0001, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.09);
        }
      } catch {
        // Audio feedback is best-effort and should never block gameplay.
      }

      const id = window.setTimeout(() => setTickPulse(false), 420);
      return () => window.clearTimeout(id);
    }

    prevTrackerRef.current = electionTracker;
    return undefined;
  }, [electionTracker]);

  useEffect(() => {
    prevTrackerRef.current = electionTracker;
  }, [electionTracker]);

  return (
    <div className="space-y-3">
      {/* Liberal Track */}
      <div className="flex items-center gap-3">
        <span className="text-liberal font-semibold text-xs uppercase tracking-wider w-16 shrink-0"
              style={{ fontFamily: 'Cinzel, serif' }}>
          Liberal
        </span>
        <div className="flex gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={`lib-${i}`}
              className={`track-slot liberal ${i < liberalCount ? 'filled' : ''}`}
            >
              {i < liberalCount ? '🕊️' : i + 1}
            </div>
          ))}
        </div>
        {liberalCount >= 5 && (
          <span className="text-success text-xs font-bold animate-fade-in">WIN!</span>
        )}
      </div>

      {/* Fascist Track */}
      <div className="flex items-center gap-3">
        <span className="text-fascist font-semibold text-xs uppercase tracking-wider w-16 shrink-0"
              style={{ fontFamily: 'Cinzel, serif' }}>
          Fascist
        </span>
        <div className="flex gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={`fas-${i}`}
              className={`track-slot fascist ${i < fascistCount ? 'filled' : ''}`}
              title={powers[i] || undefined}
            >
              {i < fascistCount ? '💀' : powers[i] || (i + 1)}
            </div>
          ))}
        </div>
        {fascistCount >= 6 && (
          <span className="text-danger text-xs font-bold animate-fade-in">WIN!</span>
        )}
      </div>

      {/* Election Tracker */}
      <div className="flex items-center gap-3">
        <span className="text-text-muted text-xs uppercase tracking-wider w-16 shrink-0">
          Tracker
        </span>
        <div className={`election-gauge-wrap ${tickPulse ? 'tick-pulse' : ''}`}>
          <div className={`election-gauge ${electionTracker === 2 ? 'warning' : ''}`}>
            <div
              className={`election-gauge-fill ${electionTracker === 2 ? 'warning' : ''}`}
              style={{ width: `${Math.min(100, (electionTracker / 3) * 100)}%` }}
            />
            <div className="election-gauge-steps">
              {Array.from({ length: 3 }).map((_, i) => (
                <span
                  key={`et-${i}`}
                  className={`election-step ${i < electionTracker ? 'filled' : ''} ${electionTracker === 2 && i === 1 ? 'warning' : ''}`}
                >
                  {i + 1}
                </span>
              ))}
            </div>
          </div>
        </div>
        {electionTracker >= 3 && (
          <span className="text-warning text-xs font-bold animate-fade-in">CHAOS!</span>
        )}
      </div>
    </div>
  );
}
