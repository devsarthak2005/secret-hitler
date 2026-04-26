import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { animated, useTrail } from 'react-spring';
import { api } from '../services/api';
import { useLobbyStore } from '../store/lobbyStore';

export default function HomePage() {
  const navigate = useNavigate();
  const setRoom = useLobbyStore((s) => s.setRoom);

  const [mode, setMode] = useState<'idle' | 'create' | 'join'>('idle');
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const ctaTrail = useTrail(2, {
    opacity: mode === 'idle' ? 1 : 0,
    transform: mode === 'idle' ? 'translate3d(0,0,0)' : 'translate3d(0,36px,0)',
    from: { opacity: 0, transform: 'translate3d(0,48px,0)' },
    config: { mass: 1, tension: 250, friction: 21 },
  });

  const handleCreate = async () => {
    if (!name.trim() || name.trim().length < 2) {
      setError('Name must be at least 2 characters');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await api.createRoom(name.trim());
      setRoom(data.roomCode, data.playerId, name.trim());
      navigate(`/lobby/${data.roomCode}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create room');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!name.trim() || name.trim().length < 2) {
      setError('Name must be at least 2 characters');
      return;
    }
    if (!roomCode.trim()) {
      setError('Room code is required');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await api.joinRoom(roomCode.trim().toUpperCase(), name.trim());
      setRoom(data.roomCode, data.playerId, name.trim());
      navigate(`/lobby/${data.roomCode}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to join room');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-animated flex items-center justify-center p-4">
      {/* Decorative background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-fascist/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-liberal/5 rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-md animate-fade-in">
        {/* Logo/Title */}
        <motion.div
          className="text-center mb-10"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        >
          <h1
            className="font-[var(--font-heading)] text-5xl font-black tracking-wider text-text-primary mb-2"
              style={{ fontFamily: 'Cinzel, serif' }}>
            SECRET
          </h1>
          <h1
            className="font-[var(--font-heading)] text-6xl font-black tracking-widest mb-4"
              style={{
                fontFamily: 'Cinzel, serif',
                background: 'linear-gradient(135deg, #dc2626, #d4a843)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}>
            HITLER
          </h1>
          <p className="text-text-secondary text-sm tracking-[0.3em] uppercase">
            A Game of Deception & Betrayal
          </p>
        </motion.div>

        {/* Card */}
        <div className="glass-card-strong p-8">
          {mode === 'idle' && (
            <div className="space-y-4 animate-fade-in">
              <animated.div style={ctaTrail[0]}>
                <button
                  id="btn-create-room"
                  onClick={() => setMode('create')}
                  className="btn-primary w-full text-center"
                >
                  🏛️ Create Room
                </button>
              </animated.div>
              <animated.div style={ctaTrail[1]}>
                <button
                  id="btn-join-room"
                  onClick={() => setMode('join')}
                  className="btn-secondary w-full text-center"
                >
                  🚪 Join Room
                </button>
              </animated.div>
            </div>
          )}

          {mode === 'create' && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-xl font-semibold text-center mb-2" style={{ fontFamily: 'Cinzel, serif' }}>
                Create a Room
              </h2>
              <input
                id="input-player-name"
                type="text"
                className="input-field"
                placeholder="Your display name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={20}
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              />
              {error && <p className="text-danger text-sm text-center">{error}</p>}
              <button
                id="btn-confirm-create"
                onClick={handleCreate}
                className="btn-primary w-full text-center"
                disabled={loading}
              >
                {loading ? '⏳ Creating...' : '✨ Create Game'}
              </button>
              <button
                onClick={() => { setMode('idle'); setError(''); }}
                className="btn-secondary w-full text-center text-sm"
              >
                ← Back
              </button>
            </div>
          )}

          {mode === 'join' && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-xl font-semibold text-center mb-2" style={{ fontFamily: 'Cinzel, serif' }}>
                Join a Room
              </h2>
              <input
                id="input-room-code"
                type="text"
                className="input-field text-center uppercase tracking-[0.5em] text-lg"
                placeholder="ROOM CODE"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                maxLength={6}
                autoFocus
              />
              <input
                id="input-join-name"
                type="text"
                className="input-field"
                placeholder="Your display name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={20}
                onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
              />
              {error && <p className="text-danger text-sm text-center">{error}</p>}
              <button
                id="btn-confirm-join"
                onClick={handleJoin}
                className="btn-primary w-full text-center"
                disabled={loading}
              >
                {loading ? '⏳ Joining...' : '🚀 Join Game'}
              </button>
              <button
                onClick={() => { setMode('idle'); setError(''); }}
                className="btn-secondary w-full text-center text-sm"
              >
                ← Back
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-text-muted text-xs mt-8">
          5–10 Players • Real-time Multiplayer • Open Source
        </p>
      </div>
    </div>
  );
}
