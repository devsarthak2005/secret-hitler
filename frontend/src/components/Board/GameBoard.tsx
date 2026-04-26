import { useEffect, useRef, useState } from 'react';
import type { GameState } from '../../types/game';
import PolicyTrack from './PolicyTrack';
import PlayerSeat from './PlayerSeat';

interface Props {
  gameState: GameState;
  playerId: string;
  sendMessage: (dest: string, body: unknown) => void;
  roomCode: string;
}

export default function GameBoard({ gameState, playerId, sendMessage, roomCode }: Props) {
  const phase = gameState.phase;
  const isNominationPhase = phase === 'ELECTION_NOMINATION' && gameState.currentPresidentId === playerId;
  const isExecutivePhase = phase === 'EXECUTIVE_ACTION' && gameState.currentPresidentId === playerId;
  const [executedPlayerId, setExecutedPlayerId] = useState<string | null>(null);
  const [executionFlash, setExecutionFlash] = useState(false);
  const [hitlerExecutionFlash, setHitlerExecutionFlash] = useState(false);
  const [executionTargeting, setExecutionTargeting] = useState(false);
  const [executionCrosshairPos, setExecutionCrosshairPos] = useState<{ x: number; y: number }>({ x: 120, y: 120 });
  const [executionPreWhite, setExecutionPreWhite] = useState(false);
  const [executionPreRed, setExecutionPreRed] = useState(false);
  const prevAliveMapRef = useRef<Record<string, boolean>>({});
  const boardRef = useRef<HTMLDivElement | null>(null);
  const needsPlayerSelection = isNominationPhase || 
    (isExecutivePhase && ['INVESTIGATE_LOYALTY', 'SPECIAL_ELECTION', 'EXECUTION'].includes(gameState.pendingExecutiveAction));

  useEffect(() => {
    const nextAliveMap: Record<string, boolean> = {};
    gameState.players.forEach((p) => {
      nextAliveMap[p.playerId] = p.alive;
    });

    const executed = gameState.players.find((p) => {
      const wasAlive = prevAliveMapRef.current[p.playerId];
      return wasAlive === true && p.alive === false;
    });

    if (executed) {
      setExecutedPlayerId(executed.playerId);
      setExecutionFlash(true);

      const latestExecutionEvent = [...gameState.events]
        .reverse()
        .find((e) => e.type === 'EXECUTION');
      const eventMentionsHitler = latestExecutionEvent?.description.toLowerCase().includes('hitler') ?? false;
      const hitlerExecuted = executed.role === 'HITLER' || eventMentionsHitler;

      if (hitlerExecuted) {
        setHitlerExecutionFlash(true);
      }

      const flashTimer = window.setTimeout(() => setExecutionFlash(false), 260);
      const clearSeatTimer = window.setTimeout(() => setExecutedPlayerId(null), 2400);
      const hitlerTimer = window.setTimeout(() => setHitlerExecutionFlash(false), 900);

      prevAliveMapRef.current = nextAliveMap;

      return () => {
        window.clearTimeout(flashTimer);
        window.clearTimeout(clearSeatTimer);
        window.clearTimeout(hitlerTimer);
      };
    }

    prevAliveMapRef.current = nextAliveMap;
    return undefined;
  }, [gameState.events, gameState.players]);

  const handlePlayerSelect = (targetId: string) => {
    if (isNominationPhase) {
      sendMessage(`/app/room/${roomCode}/nominate`, { targetPlayerId: targetId });
    } else if (isExecutivePhase) {
      if (gameState.pendingExecutiveAction === 'EXECUTION') {
        if (executionTargeting) return;

        setExecutionTargeting(true);

        const boardRect = boardRef.current?.getBoundingClientRect();
        if (boardRect) {
          setExecutionCrosshairPos({ x: 28, y: boardRect.height / 2 });
          window.setTimeout(() => {
            const targetEl = boardRef.current?.querySelector<HTMLElement>(`[data-player-id="${targetId}"]`);
            if (targetEl) {
              const targetRect = targetEl.getBoundingClientRect();
              setExecutionCrosshairPos({
                x: targetRect.left - boardRect.left + targetRect.width / 2,
                y: targetRect.top - boardRect.top + targetRect.height / 2,
              });
            }
          }, 80);
        }

        const heartbeatInterval = window.setInterval(() => {
          try {
            const Ctx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
            if (!Ctx) return;
            const ctx = new Ctx();
            const pulse = (frequency: number, start: number, duration: number) => {
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(frequency, start);
              gain.gain.setValueAtTime(0.0001, start);
              gain.gain.exponentialRampToValueAtTime(0.08, start + 0.01);
              gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start(start);
              osc.stop(start + duration + 0.02);
            };

            pulse(96, ctx.currentTime, 0.1);
            pulse(86, ctx.currentTime + 0.14, 0.1);
          } catch {
            // Heartbeat is best-effort and should never block gameplay.
          }
        }, 760);

        window.setTimeout(() => {
          setExecutionPreWhite(true);
          window.setTimeout(() => {
            setExecutionPreWhite(false);
            setExecutionPreRed(true);
          }, 120);
        }, 2820);

        window.setTimeout(() => {
          setExecutionPreRed(false);
          setExecutionTargeting(false);
          window.clearInterval(heartbeatInterval);
          sendMessage(`/app/room/${roomCode}/executive`, {
            action: gameState.pendingExecutiveAction,
            targetPlayerId: targetId,
          });
        }, 3000);

        return;
      }

      sendMessage(`/app/room/${roomCode}/executive`, {
        action: gameState.pendingExecutiveAction,
        targetPlayerId: targetId,
      });
    }
  };

  const canSelect = (player: typeof gameState.players[0]) => {
    if (!needsPlayerSelection || executionTargeting) return false;
    if (player.playerId === playerId) return false;
    if (!player.alive) return false;
    if (isNominationPhase) {
      // Check term limits
      return !player.isTermLimited;
    }
    if (isExecutivePhase && gameState.pendingExecutiveAction === 'INVESTIGATE_LOYALTY') {
      // Can't investigate already-investigated players (handled server-side)
      return true;
    }
    return true;
  };

  const actionLabel = isNominationPhase
    ? 'Nominate'
    : isExecutivePhase && gameState.pendingExecutiveAction === 'EXECUTION'
      ? 'Execute'
      : isExecutivePhase && gameState.pendingExecutiveAction === 'INVESTIGATE_LOYALTY'
        ? 'Investigate'
        : isExecutivePhase && gameState.pendingExecutiveAction === 'SPECIAL_ELECTION'
          ? 'Choose'
          : 'Select';

  return (
    <div ref={boardRef} className="glass-card p-4 flex-1 flex flex-col gap-4 board-frame">
      {executionFlash && <div className="execution-white-flash" aria-hidden="true" />}
      {hitlerExecutionFlash && <div className="hitler-kill-flash" aria-hidden="true" />}
      {executionPreWhite && <div className="execution-prewhite" aria-hidden="true" />}
      {executionPreRed && <div className="execution-prered" aria-hidden="true" />}
      {executionTargeting && (
        <div className="execution-targeting-layer" aria-hidden="true">
          <div
            className="execution-crosshair"
            style={{ left: `${executionCrosshairPos.x}px`, top: `${executionCrosshairPos.y}px` }}
          />
        </div>
      )}

      {/* Policy Tracks */}
      <PolicyTrack
        liberalCount={gameState.liberalPolicies}
        fascistCount={gameState.fascistPolicies}
        electionTracker={gameState.electionTracker}
        playerCount={gameState.players.length}
      />

      {/* Player Ring */}
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-wrap justify-center gap-2 max-w-3xl">
          {gameState.players.map((player) => (
            <PlayerSeat
              key={player.playerId}
              player={player}
              isMe={player.playerId === playerId}
              selectable={canSelect(player)}
              actionLabel={actionLabel}
              onSelect={() => handlePlayerSelect(player.playerId)}
              showRole={phase === 'GAME_OVER'}
              recentlyExecuted={executedPlayerId === player.playerId}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
