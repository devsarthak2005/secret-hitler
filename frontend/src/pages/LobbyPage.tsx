import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useLobbyStore } from '../store/lobbyStore';
import { useGameStore } from '../store/gameStore';
import { api } from '../services/api';
import { useWebSocket } from '../hooks/useWebSocket';

export default function LobbyPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const { playerId, roomState, setRoomState, clearRoom } = useLobbyStore();
  const gameState = useGameStore((s) => s.gameState);
  
  // MUST call this to connect and subscribe to real-time updates
  useWebSocket(code ?? null);

  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [showGameTransition, setShowGameTransition] = useState(false);
  const [curtainReveal, setCurtainReveal] = useState(false);
  const transitionStartedRef = useRef(false);
  const revealTimerRef = useRef<number | null>(null);
  const navTimerRef = useRef<number | null>(null);

  // Fetch initial room state
  useEffect(() => {
    if (!code) return;
    api.getRoomState(code).then(setRoomState).catch(console.error);
  }, [code, setRoomState]);

  // Redirect to game when game starts
  useEffect(() => {
    if (!gameState || gameState.phase === 'LOBBY' || !code) return;
    if (transitionStartedRef.current) return;

    transitionStartedRef.current = true;
    setShowGameTransition(true);

    revealTimerRef.current = window.setTimeout(() => setCurtainReveal(true), 880);
    navTimerRef.current = window.setTimeout(() => navigate(`/game/${code}`, { replace: true }), 1650);
  }, [gameState?.phase, code, navigate]);

  useEffect(() => {
    return () => {
      if (revealTimerRef.current !== null) {
        window.clearTimeout(revealTimerRef.current);
      }
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
      }
    };
  }, []);

  // Redirect if no session
  useEffect(() => {
    if (!playerId || !code) {
      navigate('/');
    }
  }, [playerId, code, navigate]);

  const handleReady = async () => {
    if (!code || !playerId) return;
    try {
      await api.toggleReady(code, playerId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  };

  const handleStart = async () => {
    if (!code || !playerId) return;
    try {
      await api.startGame(code, playerId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  };

  const handleKick = async (targetId: string) => {
    if (!code || !playerId) return;
    try {
      await api.kickPlayer(code, playerId, targetId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  };

  const handleLeave = async () => {
    if (!code || !playerId) return;
    try {
      await api.leaveRoom(code, playerId);
      clearRoom();
      navigate('/');
    } catch {
      clearRoom();
      navigate('/');
    }
  };

  const copyCode = () => {
    if (code) {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const isHost = roomState?.hostPlayerId === playerId;
  const myPlayer = roomState?.players.find((p) => p.playerId === playerId);
  const canStart = roomState?.canStart ?? false;

  return (
    <div className="min-h-screen bg-gradient-animated flex items-center justify-center p-4">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/5 w-80 h-80 bg-gold/5 rounded-full blur-[100px]" />
        <div className="absolute bottom-1/3 right-1/5 w-80 h-80 bg-liberal/5 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 w-full max-w-lg animate-fade-in">
        {/* Room Code */}
        <div className="text-center mb-8">
          <p className="text-text-secondary text-sm uppercase tracking-widest mb-2">Room Code</p>
          <button
            id="btn-copy-code"
            onClick={copyCode}
            className="text-5xl font-black tracking-[0.5em] text-gold hover:text-gold-dark transition-colors cursor-pointer bg-transparent border-none"
            style={{ fontFamily: 'Cinzel, serif' }}
            title="Click to copy"
          >
            {code}
          </button>
          {copied && <p className="text-success text-sm mt-1 animate-fade-in">📋 Copied!</p>}
        </div>

        {/* Player List */}
        <div className="glass-card-strong p-6 mb-4">
          <h2 className="text-lg font-semibold mb-4 text-center" style={{ fontFamily: 'Cinzel, serif' }}>
            Players ({roomState?.players.length ?? 0}/10)
          </h2>

          <div className="space-y-2">
            {roomState?.players.map((player) => (
              <div
                key={player.playerId}
                className="flex items-center justify-between px-4 py-3 rounded-xl bg-bg-glass border border-border transition-all"
              >
                <div className="flex items-center gap-3">
                  {/* Ready indicator */}
                  <div
                    className={`w-3 h-3 rounded-full transition-colors ${
                      player.ready ? 'bg-success' : 'bg-text-muted'
                    }`}
                  />
                  <span className="font-medium">
                    {player.name}
                    {player.isHost && (
                      <span className="ml-2 text-gold text-sm">👑</span>
                    )}
                    {player.playerId === playerId && (
                      <span className="ml-1 text-text-muted text-xs">(you)</span>
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    player.ready
                      ? 'bg-success/20 text-success'
                      : 'bg-warning/20 text-warning'
                  }`}>
                    {player.ready ? 'Ready' : 'Not Ready'}
                  </span>
                  {isHost && player.playerId !== playerId && (
                    <button
                      onClick={() => handleKick(player.playerId)}
                      className="text-danger text-xs hover:bg-danger/20 px-2 py-1 rounded-lg transition-colors"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {(roomState?.players.length ?? 0) < 5 && (
            <p className="text-text-muted text-sm text-center mt-4">
              Need at least {5 - (roomState?.players.length ?? 0)} more player(s) to start
            </p>
          )}
        </div>

        {/* Error */}
        {error && (
          <p className="text-danger text-sm text-center mb-4">{error}</p>
        )}

        {/* Controls */}
        <div className="flex gap-3">
          <button
            id="btn-leave"
            onClick={handleLeave}
            className="btn-secondary flex-1 text-center"
          >
            Leave
          </button>

          {!isHost && (
            <button
              id="btn-ready"
              onClick={handleReady}
              className={`flex-1 text-center ${
                myPlayer?.ready ? 'btn-secondary' : 'btn-primary'
              }`}
            >
              {myPlayer?.ready ? '✓ Ready' : 'Ready Up'}
            </button>
          )}

          {isHost && (
            <button
              id="btn-start-game"
              onClick={handleStart}
              className="btn-primary flex-1 text-center"
              disabled={!canStart}
            >
              {canStart ? '🚀 Start Game' : `Waiting for players...`}
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showGameTransition && (
          <motion.div
            className="lobby-game-transition"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <div className="transition-curtain left" data-open={curtainReveal} />
            <div className="transition-curtain right" data-open={curtainReveal} />
            <div className="transition-center">
              <div className="transition-wax-seal" />
              <p className="transition-title">Summoning The Cabinet</p>
              <p className="transition-subtitle">Preparing chamber...</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
