import { useEffect, useCallback, useRef } from 'react';
import { wsService } from '../services/websocket';
import { useGameStore } from '../store/gameStore';
import { useLobbyStore } from '../store/lobbyStore';
import type { GameState, RoleReveal, PrivateMessage, VoteResult, ChatMessage, RoomState } from '../types/game';

export function useWebSocket(roomCode: string | null) {
  const { setGameState, setRoleReveal, setPrivateMessage, setVoteResult, addChatMessage } = useGameStore();
  const { setRoomState } = useLobbyStore();
  const playerId = useLobbyStore((s) => s.playerId);
  const subscribedRef = useRef(false);

  const connect = useCallback(async () => {
    if (!roomCode || !playerId) return;

    try {
      await wsService.connect();

      // Register session with backend
      wsService.send(`/app/room/${roomCode}/register`, { playerId });

      if (subscribedRef.current) return;
      subscribedRef.current = true;

      // Subscribe to lobby updates
      wsService.subscribe(`/topic/room/${roomCode}/lobby`, (data) => {
        setRoomState(data as RoomState);
      });

      // Subscribe to personal game state
      wsService.subscribe(`/topic/player/${playerId}/game-state`, (data) => {
        setGameState(data as GameState);
      });

      // Subscribe to private messages (role reveals, policy draws, etc.)
      wsService.subscribe(`/topic/player/${playerId}/private`, (data) => {
        const msg = data as PrivateMessage | RoleReveal;
        if (msg.type === 'ROLE_REVEAL') {
          setRoleReveal(msg as RoleReveal);
        } else {
          setPrivateMessage(msg as PrivateMessage);
        }
      });

      // Subscribe to vote results
      wsService.subscribe(`/topic/room/${roomCode}/votes`, (data) => {
        setVoteResult(data as VoteResult);
      });

      // Subscribe to chat
      wsService.subscribe(`/topic/room/${roomCode}/chat`, (data) => {
        addChatMessage(data as ChatMessage);
      });
    } catch (err) {
      console.error('WebSocket connection failed:', err);
    }
  }, [roomCode, playerId, setGameState, setRoleReveal, setPrivateMessage, setVoteResult, addChatMessage, setRoomState]);

  useEffect(() => {
    connect();
    return () => {
      subscribedRef.current = false;
    };
  }, [connect]);

  const sendMessage = useCallback(
    (destination: string, body: unknown = {}) => {
      wsService.send(destination, body);
    },
    []
  );

  return { sendMessage, isConnected: wsService.isConnected };
}
