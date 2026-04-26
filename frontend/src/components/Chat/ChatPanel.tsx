import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import { useLobbyStore } from '../../store/lobbyStore';

interface Props {
  roomCode: string;
  sendMessage: (dest: string, body: unknown) => void;
}

export default function ChatPanel({ roomCode, sendMessage }: Props) {
  const [msg, setMsg] = useState('');
  const messages = useGameStore((s) => s.chatMessages);
  const playerId = useLobbyStore((s) => s.playerId);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!msg.trim()) return;
    sendMessage(`/app/room/${roomCode}/chat`, { message: msg.trim() });
    setMsg('');
  };

  return (
    <div className="glass-card flex flex-col h-64 lg:h-80">
      <div className="bg-white/5 border-b border-border p-2">
        <h3 className="text-sm font-semibold uppercase tracking-wider" style={{ fontFamily: 'Cinzel, serif' }}>
          💬 Public Chat
        </h3>
      </div>
      
      <div className="flex-1 overflow-y-auto p-3 space-y-2" ref={scrollRef}>
        <AnimatePresence initial={false}>
        {messages.map((m, i) => {
          const isMe = m.playerId === playerId;
          return (
            <motion.div
              key={`${m.timestamp}-${i}`}
              className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              initial={{ y: 20, opacity: 0, scale: 0.96 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              layout
            >
              <span className="text-[10px] text-text-muted mb-0.5 px-1">{m.playerName}</span>
              <div className={`px-3 py-1.5 rounded-xl max-w-[90%] text-sm ${
                isMe ? 'bg-gold/20 text-gold-dark rounded-tr-none' : 'bg-white/10 text-text-primary rounded-tl-none'
              }`}>
                {m.message}
              </div>
            </motion.div>
          );
        })}
        </AnimatePresence>
      </div>

      <div className="p-2 border-t border-border flex gap-2">
        <input
          type="text"
          className="flex-1 bg-white/5 border border-border rounded-lg px-3 py-1.5 text-sm outline-none focus:border-gold transition-colors"
          placeholder="Message..."
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          maxLength={200}
        />
        <button
          onClick={handleSend}
          className="bg-gold hover:bg-gold-dark text-black rounded-lg px-3 py-1.5 text-sm font-bold transition-colors"
        >
          ➤
        </button>
      </div>
    </div>
  );
}
