import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoomState } from '../types/game';

interface LobbyStore {
  roomCode: string | null;
  playerId: string | null;
  playerName: string | null;
  roomState: RoomState | null;

  setRoom: (code: string, playerId: string, playerName: string) => void;
  setRoomState: (state: RoomState) => void;
  clearRoom: () => void;
}

export const useLobbyStore = create<LobbyStore>()(
  persist(
    (set) => ({
      roomCode: null,
      playerId: null,
      playerName: null,
      roomState: null,

      setRoom: (code, playerId, playerName) =>
        set({ roomCode: code, playerId, playerName }),

      setRoomState: (state) => set({ roomState: state }),

      clearRoom: () =>
        set({ roomCode: null, playerId: null, playerName: null, roomState: null }),
    }),
    {
      name: 'sh-lobby',
    }
  )
);
