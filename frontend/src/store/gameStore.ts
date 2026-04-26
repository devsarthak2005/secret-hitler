import { create } from 'zustand';
import type { GameState, RoleReveal, PrivateMessage, VoteResult, ChatMessage } from '../types/game';

interface GameStore {
  // Game state
  gameState: GameState | null;
  setGameState: (state: GameState) => void;

  // Role
  roleReveal: RoleReveal | null;
  setRoleReveal: (reveal: RoleReveal) => void;
  roleAcknowledged: boolean;
  acknowledgeRole: () => void;

  // Private messages
  privateMessage: PrivateMessage | null;
  setPrivateMessage: (msg: PrivateMessage) => void;
  clearPrivateMessage: () => void;

  // Voting
  voteResult: VoteResult | null;
  setVoteResult: (result: VoteResult) => void;
  clearVoteResult: () => void;
  myVote: string | null;
  setMyVote: (vote: string) => void;

  // Chat
  chatMessages: ChatMessage[];
  addChatMessage: (msg: ChatMessage) => void;

  // Policy hand
  policyHand: string[] | null;
  setPolicyHand: (hand: string[]) => void;
  clearPolicyHand: () => void;

  // Selection
  selectedPlayerForAction: string | null;
  setSelectedPlayerForAction: (id: string | null) => void;

  // Reset
  resetGame: () => void;
}

export const useGameStore = create<GameStore>((set) => ({
  gameState: null,
  setGameState: (state) => set({ gameState: state }),

  roleReveal: null,
  setRoleReveal: (reveal) => set({ roleReveal: reveal }),
  roleAcknowledged: false,
  acknowledgeRole: () => set({ roleAcknowledged: true }),

  privateMessage: null,
  setPrivateMessage: (msg) => {
    set({ privateMessage: msg });
    if (msg.type === 'POLICY_DRAW' || msg.type === 'CHANCELLOR_HAND') {
      set({ policyHand: msg.policies ?? null });
    }
  },
  clearPrivateMessage: () => set({ privateMessage: null }),

  voteResult: null,
  setVoteResult: (result) => set({ voteResult: result }),
  clearVoteResult: () => set({ voteResult: null, myVote: null }),

  myVote: null,
  setMyVote: (vote) => set({ myVote: vote }),

  chatMessages: [],
  addChatMessage: (msg) =>
    set((state) => ({
      chatMessages: [...state.chatMessages.slice(-200), msg],
    })),

  policyHand: null,
  setPolicyHand: (hand) => set({ policyHand: hand }),
  clearPolicyHand: () => set({ policyHand: null }),

  selectedPlayerForAction: null,
  setSelectedPlayerForAction: (id) => set({ selectedPlayerForAction: id }),

  resetGame: () =>
    set({
      gameState: null,
      roleReveal: null,
      roleAcknowledged: false,
      privateMessage: null,
      voteResult: null,
      myVote: null,
      chatMessages: [],
      policyHand: null,
      selectedPlayerForAction: null,
    }),
}));
