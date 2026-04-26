package com.secrethitler.dto.response;

import lombok.*;

import java.util.List;

/**
 * Per-player filtered game state. Secret information (roles, policy hands)
 * is only included for the relevant player.
 */
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class GameStateResponse {
    private String roomCode;
    private String phase;
    private int liberalPolicies;
    private int fascistPolicies;
    private int electionTracker;
    private int deckSize;
    private int discardSize;
    private boolean vetoUnlocked;

    // Current government
    private String currentPresidentId;
    private String chancellorNomineeId;
    private String currentChancellorId;
    private String previousPresidentId;
    private String previousChancellorId;

    // Players (public info only)
    private List<PublicPlayerInfo> players;

    // Private info (only for the requesting player)
    private String myPlayerId;
    private String myRole;
    private String myParty;

    // Pending executive action
    private String pendingExecutiveAction;

    // Winner
    private String winningSide;

    // Game events (public ones)
    private List<GameEventInfo> events;

    @Getter @Setter
    @NoArgsConstructor @AllArgsConstructor
    @Builder
    public static class PublicPlayerInfo {
        private String playerId;
        private String name;
        private boolean alive;
        private boolean connected;
        private boolean hasVoted;
        private int seatOrder;
        private boolean isPresident;
        private boolean isChancellor;
        private boolean isNominee;
        private boolean isTermLimited;
        // Only revealed after game over
        private String role;
        private String party;
    }

    @Getter @Setter
    @NoArgsConstructor @AllArgsConstructor
    @Builder
    public static class GameEventInfo {
        private String type;
        private String description;
        private long timestamp;
    }
}
