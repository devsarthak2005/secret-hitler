export interface Player {
  playerId: string;
  name: string;
  alive: boolean;
  connected: boolean;
  hasVoted: boolean;
  seatOrder: number;
  isPresident: boolean;
  isChancellor: boolean;
  isNominee: boolean;
  isTermLimited: boolean;
  role?: string;
  party?: string;
}

export interface LobbyPlayer {
  playerId: string;
  name: string;
  ready: boolean;
  isHost: boolean;
  connected: boolean;
}

export interface GameState {
  roomCode: string;
  phase: GamePhase;
  liberalPolicies: number;
  fascistPolicies: number;
  electionTracker: number;
  deckSize: number;
  discardSize: number;
  vetoUnlocked: boolean;
  currentPresidentId: string;
  chancellorNomineeId: string;
  currentChancellorId: string;
  previousPresidentId: string;
  previousChancellorId: string;
  players: Player[];
  myPlayerId: string;
  myRole: string;
  myParty: string;
  pendingExecutiveAction: string;
  winningSide: string;
  events: GameEvent[];
}

export interface RoomState {
  roomCode: string;
  phase: string;
  hostPlayerId: string;
  players: LobbyPlayer[];
  canStart: boolean;
}

export interface GameEvent {
  type: string;
  description: string;
  timestamp: number;
}

export type GamePhase =
  | 'LOBBY'
  | 'NIGHT'
  | 'ELECTION_NOMINATION'
  | 'ELECTION_VOTING'
  | 'LEGISLATIVE_PRESIDENT'
  | 'LEGISLATIVE_CHANCELLOR'
  | 'EXECUTIVE_ACTION'
  | 'VETO_REQUESTED'
  | 'GAME_OVER';

export type Role = 'LIBERAL' | 'FASCIST' | 'HITLER';
export type Party = 'LIBERAL' | 'FASCIST';
export type PolicyType = 'LIBERAL' | 'FASCIST';
export type Vote = 'JA' | 'NEIN';

export interface RoleReveal {
  type: 'ROLE_REVEAL';
  role: Role;
  party: Party;
  teammates: Teammate[];
}

export interface Teammate {
  playerId: string;
  name: string;
  role: string;
}

export interface PrivateMessage {
  type: string;
  policies?: string[];
  targetPlayerId?: string;
  targetPlayerName?: string;
  targetParty?: string;
  message?: string;
}

export interface VoteResult {
  type: 'VOTE_RESULT';
  votes: Record<string, string>;
  passed: boolean;
  jaCount: number;
  neinCount: number;
}

export interface ChatMessage {
  playerId: string;
  playerName: string;
  message: string;
  timestamp: number;
}
