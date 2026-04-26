import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useGameStore } from '../../store/gameStore';

export default function GameOverScreen() {
  const gameState = useGameStore((s) => s.gameState);
  const isGameOver = gameState?.phase === 'GAME_OVER';
  const isLiberalWin = isGameOver && gameState.winningSide === 'LIBERAL';
  const isFascistWin = isGameOver && gameState.winningSide === 'FASCIST';
  const [burnCount, setBurnCount] = useState(0);
  const lightningCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const headline = isLiberalWin ? 'LIBERALS WIN' : 'FASCISTS WIN';
  const letters = useMemo(() => headline.split(''), [headline]);

  useEffect(() => {
    if (!isLiberalWin) return;

    const end = Date.now() + 2600;
    const colors = ['#60a5fa', '#dbeafe', '#93c5fd', '#ffffff'];

    const burst = () => {
      confetti({
        particleCount: 42,
        angle: 58,
        spread: 66,
        startVelocity: 45,
        origin: { x: 0, y: 0.82 },
        colors,
      });

      confetti({
        particleCount: 42,
        angle: 122,
        spread: 66,
        startVelocity: 45,
        origin: { x: 1, y: 0.82 },
        colors,
      });

      if (Date.now() < end) {
        window.requestAnimationFrame(burst);
      }
    };

    burst();
  }, [isLiberalWin]);

  useEffect(() => {
    if (!isFascistWin) return;

    setBurnCount(0);
    let idx = 0;
    const interval = window.setInterval(() => {
      idx += 1;
      setBurnCount(idx);
      if (idx >= letters.length) {
        window.clearInterval(interval);
      }
    }, 110);

    return () => window.clearInterval(interval);
  }, [isFascistWin, letters.length]);

  useEffect(() => {
    if (!isFascistWin || !lightningCanvasRef.current) return;

    const canvas = lightningCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const drawBolt = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = 'rgba(255, 56, 56, 0.95)';
      ctx.lineWidth = 2;
      ctx.shadowBlur = 18;
      ctx.shadowColor = 'rgba(255, 56, 56, 0.9)';

      const startX = Math.random() * canvas.width;
      let x = startX;
      let y = 0;

      ctx.beginPath();
      ctx.moveTo(x, y);
      while (y < canvas.height * 0.85) {
        x += (Math.random() - 0.5) * 52;
        y += Math.random() * 36 + 18;
        ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 0, 0, 0.14)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    };

    resize();
    window.addEventListener('resize', resize);

    const flashes: number[] = [];
    for (let i = 0; i < 5; i += 1) {
      flashes.push(window.setTimeout(drawBolt, 120 + i * 190));
      flashes.push(window.setTimeout(() => ctx.clearRect(0, 0, canvas.width, canvas.height), 200 + i * 190));
    }

    return () => {
      flashes.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [isFascistWin]);

  if (!gameState || !isGameOver) return null;

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center backdrop-blur-md endgame-overlay ${isLiberalWin ? 'liberal' : 'fascist'} ${isFascistWin ? 'fascist-shake' : ''}`}>
      {isLiberalWin && <div className="liberal-flood" aria-hidden="true" />}

      {isFascistWin && (
        <>
          <canvas ref={lightningCanvasRef} className="fascist-lightning-canvas" aria-hidden="true" />
          <div className="fascist-vignette-close" aria-hidden="true" />
          <div className="fascist-smoke-layer" aria-hidden="true">
            {Array.from({ length: 14 }).map((_, i) => (
              <span key={i} className="smoke-plume" style={{ left: `${(i + 1) * 6.5}%`, animationDelay: `${i * 0.22}s` }} />
            ))}
          </div>
        </>
      )}

      {isLiberalWin && (
        <div className="dove-wave-layer" aria-hidden="true">
          {Array.from({ length: 7 }).map((_, i) => (
            <motion.svg
              key={i}
              viewBox="0 0 48 32"
              className="dove-svg"
              initial={{ x: -100, y: 40 + i * 12, opacity: 0 }}
              animate={{ x: window.innerWidth + 100, y: -30 + i * 10, opacity: [0, 1, 1, 0] }}
              transition={{ duration: 3.8, delay: i * 0.36, repeat: Infinity, repeatDelay: 2.2, ease: 'easeInOut' }}
            >
              <path d="M2 19C8 13 14 10 21 11C23 6 27 3 33 4C30 8 30 11 33 14C38 13 42 14 46 18C41 18 37 20 34 23C29 23 25 22 21 19C16 22 10 23 2 19Z" fill="rgba(216,236,255,0.92)" />
            </motion.svg>
          ))}
        </div>
      )}

      <div className="glass-card-strong p-10 max-w-2xl w-full mx-4 text-center animate-slide-up endgame-panel">
        <div className={`text-6xl mb-4 ${isLiberalWin ? 'text-liberal' : 'text-fascist'}`}>
          {isLiberalWin ? '🕊️' : '💀'}
        </div>

        {isLiberalWin ? (
          <h1 className="endgame-stamp-title" style={{ fontFamily: 'Cinzel, serif' }}>
            LIBERALS WIN
          </h1>
        ) : (
          <h1 className="endgame-burn-title" style={{ fontFamily: 'Cinzel, serif' }}>
            {letters.map((char, index) => (
              <span key={`${char}-${index}`} className={`burn-letter ${index < burnCount ? 'lit' : ''}`}>
                {char === ' ' ? '\u00A0' : char}
              </span>
            ))}
          </h1>
        )}

        <p className="text-text-secondary mb-6 mt-3">
          {gameState.events.filter((e) => e.type === 'GAME_OVER').map((e) => e.description).pop() ?? 'Game Over'}
        </p>

        <div className="space-y-2 mb-6">
          <h3 className="text-sm text-text-muted uppercase tracking-wider mb-3">Role Reveal</h3>
          <div className="grid grid-cols-2 gap-2">
            {gameState.players.map((player, idx) => (
              <motion.div
                key={player.playerId}
                className="endgame-role-flip"
                initial={{ rotateY: 0 }}
                animate={{ rotateY: 180 }}
                transition={{ delay: 0.35 + idx * 0.11, duration: 0.55 }}
                style={{ transformStyle: 'preserve-3d' }}
              >
                <div className="endgame-role-face endgame-role-front">IDENTITY SEALED</div>
                <div
                  className={`endgame-role-face endgame-role-back ${
                    player.role === 'LIBERAL' ? 'liberal' : player.role === 'HITLER' ? 'hitler' : 'fascist'
                  }`}
                >
                  <span>{!player.alive ? '💀' : player.role === 'LIBERAL' ? '🕊️' : player.role === 'HITLER' ? '👹' : '💀'}</span>
                  <span className="font-medium truncate">{player.name}</span>
                  <span className={`text-xs ml-auto font-bold ${player.role === 'LIBERAL' ? 'text-liberal' : 'text-fascist'}`}>
                    {player.role}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="flex justify-center gap-6 text-sm text-text-secondary mb-6">
          <span>🔵 Liberal Policies: {gameState.liberalPolicies}/5</span>
          <span>🔴 Fascist Policies: {gameState.fascistPolicies}/6</span>
        </div>

        <button onClick={() => window.location.href = '/'} className="btn-primary">
          🏠 Back to Home
        </button>
      </div>
    </div>
  );
}
