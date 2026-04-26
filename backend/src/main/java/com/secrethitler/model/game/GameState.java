package com.secrethitler.model.game;

import com.secrethitler.model.enums.*;
import lombok.Getter;
import lombok.Setter;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory authoritative game state. Never sent directly to clients — 
 * always filtered through DTOs to hide secret information.
 */
@Getter
@Setter
public class GameState {

    private String roomCode;
    private GamePhase phase = GamePhase.LOBBY;
    private List<PlayerState> players = new ArrayList<>();
    private String hostPlayerId;

    // Policy state
    private PolicyDeck policyDeck;
    private int liberalPolicies = 0;
    private int fascistPolicies = 0;

    // Election state
    private ElectionTracker electionTracker = new ElectionTracker();
    private int presidentialCandidateIndex = 0; // seat order index
    private String currentPresidentId;
    private String currentChancellorId;
    private String chancellorNomineeId;
    private String previousPresidentId;
    private String previousChancellorId;
    private boolean specialElectionActive = false;
    private int specialElectionReturnIndex = -1;

    // Voting
    private Map<String, Vote> pendingVotes = new ConcurrentHashMap<>();

    // Legislative session
    private List<PolicyType> presidentHand;
    private List<PolicyType> chancellorHand;

    // Executive action
    private ExecutiveAction pendingExecutiveAction = ExecutiveAction.NONE;
    private Set<String> investigatedPlayers = new HashSet<>();

    // Veto
    private boolean vetoUnlocked = false;

    // Game result
    private String winningSide;

    // Chat / events
    private List<GameEventEntry> eventLog = new ArrayList<>();

    public GameState(String roomCode) {
        this.roomCode = roomCode;
        this.policyDeck = new PolicyDeck();
    }

    public PlayerState getPlayer(String playerId) {
        return players.stream()
                .filter(p -> p.getPlayerId().equals(playerId))
                .findFirst()
                .orElse(null);
    }

    public List<PlayerState> getAlivePlayers() {
        return players.stream()
                .filter(PlayerState::isAlive)
                .toList();
    }

    public int getAlivePlayerCount() {
        return (int) players.stream().filter(PlayerState::isAlive).count();
    }

    public PlayerState getHitler() {
        return players.stream()
                .filter(p -> p.getRole() == Role.HITLER)
                .findFirst()
                .orElse(null);
    }

    public List<PlayerState> getFascists() {
        return players.stream()
                .filter(p -> p.getRole() == Role.FASCIST || p.getRole() == Role.HITLER)
                .toList();
    }

    public void addEvent(String type, String description) {
        eventLog.add(new GameEventEntry(type, description, "PUBLIC", null));
    }

    public void addPrivateEvent(String type, String description, String targetPlayerId) {
        eventLog.add(new GameEventEntry(type, description, "PRIVATE", targetPlayerId));
    }

    /**
     * Advance the presidential candidate to the next alive player.
     */
    public void advancePresidentialCandidate() {
        if (specialElectionActive) {
            // Return to normal order after special election
            presidentialCandidateIndex = specialElectionReturnIndex;
            specialElectionActive = false;
        }

        List<PlayerState> allPlayers = getPlayers();
        int attempts = 0;
        do {
            presidentialCandidateIndex = (presidentialCandidateIndex + 1) % allPlayers.size();
            attempts++;
        } while (!allPlayers.get(presidentialCandidateIndex).isAlive() && attempts < allPlayers.size());

        currentPresidentId = allPlayers.get(presidentialCandidateIndex).getPlayerId();
    }

    /**
     * Check if a player is term-limited (was previous president or chancellor).
     * In 5-player games, only previous chancellor is term-limited.
     */
    public boolean isTermLimited(String playerId) {
        if (getAlivePlayerCount() <= 5) {
            return playerId.equals(previousChancellorId);
        }
        return playerId.equals(previousPresidentId) || playerId.equals(previousChancellorId);
    }

    @Getter
    @Setter
    public static class PlayerState {
        private String playerId;
        private String name;
        private String sessionId;
        private Role role;
        private Party party;
        private boolean alive = true;
        private boolean connected = true;
        private boolean ready = false;
        private int seatOrder;
        private long disconnectTime = 0;

        public PlayerState(String playerId, String name, int seatOrder) {
            this.playerId = playerId;
            this.name = name;
            this.seatOrder = seatOrder;
        }
    }

    @Getter
    public static class GameEventEntry {
        private final String type;
        private final String description;
        private final String visibility;
        private final String targetPlayerId;
        private final long timestamp;

        public GameEventEntry(String type, String description, String visibility, String targetPlayerId) {
            this.type = type;
            this.description = description;
            this.visibility = visibility;
            this.targetPlayerId = targetPlayerId;
            this.timestamp = System.currentTimeMillis();
        }
    }
}
