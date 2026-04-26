import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { GameEvent } from '../../types/game';

interface Props {
  events: GameEvent[];
}

export default function GameLog({ events }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events]);

  const getIcon = (type: string) => {
    switch (type) {
      case 'GAME': return '🎮';
      case 'ELECTION': return '🗳️';
      case 'VOTE': return '✋';
      case 'POLICY': return '📜';
      case 'EXECUTIVE': return '⚡';
      case 'EXECUTION': return '🔫';
      case 'VETO': return '🚫';
      case 'CHAOS': return '⚡';
      case 'GAME_OVER': return '🏆';
      default: return '•';
    }
  };

  return (
    <div className="glass-card flex flex-col flex-1 min-h-[200px] lg:h-auto">
      <div className="bg-white/5 border-b border-border p-2">
        <h3 className="text-sm font-semibold uppercase tracking-wider" style={{ fontFamily: 'Cinzel, serif' }}>
          📝 Game Log
        </h3>
      </div>
      
      <div className="flex-1 overflow-y-auto p-3 space-y-2" ref={scrollRef}>
        <AnimatePresence initial={false}>
          {events.map((e, i) => {
            const age = events.length - 1 - i;
            const ageOpacity = age > 10 ? 0.25 : age > 6 ? 0.45 : age > 3 ? 0.68 : 1;

            return (
              <motion.div
                key={`${e.timestamp}-${i}`}
                className="flex gap-2 text-sm"
                initial={{ x: 42, opacity: 0 }}
                animate={{ x: 0, opacity: ageOpacity }}
                exit={{ x: -18, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 240, damping: 20 }}
                layout
              >
                <span className="shrink-0 opacity-70">{getIcon(e.type)}</span>
                <span className={`leading-snug ${
                  e.type === 'GAME_OVER' ? 'font-bold text-gold' :
                  e.type === 'EXECUTION' ? 'font-medium text-danger' :
                  e.type === 'VETO' ? 'text-warning' : 'text-text-secondary'
                }`}>
                  {e.description}
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
