package com.secrethitler.service;

import com.secrethitler.dto.response.*;
import com.secrethitler.model.enums.*;
import com.secrethitler.model.game.GameState;
import com.secrethitler.statemachine.GameStateMachine;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * Main game service orchestrating all game phases.
 * Delegates to specialized services for each phase.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class GameService {

    private final LobbyService lobbyService;
    private final RoleAssignmentService roleAssignmentService;
    private final VotingService votingService;
    private final LegislativeService legislativeService;
    private final ExecutiveActionService executiveActionService;
    private final GameStateMachine stateMachine;
    private final GameBroadcastService broadcastService;

    /**
     * Start the game: assign roles, reveal them, and begin first election.
     */
    public void startGame(String roomCode, String hostId) {
        GameState state = lobbyService.getRoom(roomCode);

        if (!hostId.equals(state.getHostPlayerId())) {
            throw new IllegalStateException("Only the host can start the game");
        }
        if (!lobbyService.canStart(roomCode)) {
            throw new IllegalStateException("Not all players are ready or invalid player count");
        }

        // Assign roles
        roleAssignmentService.assignRoles(state);

        // Transition to NIGHT phase (role reveal)
        stateMachine.transitionTo(state, GamePhase.NIGHT);
        state.addEvent("GAME", "🎮 Game started! Roles have been assigned.");

        // Send role reveals privately to each player
        for (GameState.PlayerState player : state.getPlayers()) {
            RoleRevealResponse reveal = roleAssignmentService.buildRoleReveal(state, player);
            broadcastService.sendPrivateMessage(player.getPlayerId(), reveal);
        }

        // Broadcast game state
        broadcastService.broadcastGameState(state);

        log.info("Room {}: Game started with {} players", roomCode, state.getPlayers().size());
    }

    /**
     * Called after all players acknowledge their roles. Begins the first election.
     */
    public void beginFirstElection(String roomCode) {
        GameState state = lobbyService.getRoom(roomCode);

        // Set the first presidential candidate (random start)
        state.setPresidentialCandidateIndex(-1); // Will be incremented to 0
        stateMachine.startElection(state);

        broadcastService.broadcastGameState(state);
    }

    /**
     * President nominates a chancellor candidate.
     */
    public void nominateChancellor(String roomCode, String presidentId, String nomineeId) {
        GameState state = lobbyService.getRoom(roomCode);

        if (state.getPhase() != GamePhase.ELECTION_NOMINATION) {
            throw new IllegalStateException("Not in nomination phase");
        }
        if (!presidentId.equals(state.getCurrentPresidentId())) {
            throw new IllegalStateException("You are not the President");
        }

        GameState.PlayerState nominee = state.getPlayer(nomineeId);
        if (nominee == null || !nominee.isAlive()) {
            throw new IllegalStateException("Invalid nominee");
        }
        if (nomineeId.equals(presidentId)) {
            throw new IllegalStateException("Cannot nominate yourself");
        }
        if (state.isTermLimited(nomineeId)) {
            throw new IllegalStateException("This player is term-limited");
        }

        state.setChancellorNomineeId(nomineeId);
        stateMachine.transitionTo(state, GamePhase.ELECTION_VOTING);

        state.addEvent("ELECTION", state.getPlayer(presidentId).getName()
                + " nominated " + nominee.getName() + " for Chancellor.");

        broadcastService.broadcastGameState(state);
    }

    /**
     * A player submits their vote.
     */
    public void submitVote(String roomCode, String playerId, String voteStr) {
        GameState state = lobbyService.getRoom(roomCode);

        if (state.getPhase() != GamePhase.ELECTION_VOTING) {
            throw new IllegalStateException("Not in voting phase");
        }

        Vote vote = Vote.valueOf(voteStr.toUpperCase());
        boolean allVoted = votingService.submitVote(state, playerId, vote);

        // Broadcast that this player has voted (but not how)
        broadcastService.broadcastGameState(state);

        if (allVoted) {
            resolveElection(state);
        }
    }

    private void resolveElection(GameState state) {
        VoteResultResponse result = votingService.resolveElection(state);
        broadcastService.broadcastVoteResult(state, result);

        if (result.isPassed()) {
            // Check Hitler-Chancellor win condition
            if (stateMachine.checkHitlerChancellorWin(state)) {
                broadcastService.broadcastGameState(state);
                return;
            }

            // Election passed → move to legislative
            stateMachine.electionPassed(state);
            broadcastService.broadcastGameState(state);

            // Draw policies for president
            legislativeService.drawForPresident(state);
        } else {
            // Election failed
            boolean chaos = stateMachine.electionFailed(state);

            if (chaos) {
                handleChaos(state);
            } else {
                // Start next election
                stateMachine.startElection(state);
                broadcastService.broadcastGameState(state);
            }
        }
    }

    /**
     * President discards a policy.
     */
    public void presidentDiscard(String roomCode, String playerId, int discardIndex) {
        GameState state = lobbyService.getRoom(roomCode);

        if (state.getPhase() != GamePhase.LEGISLATIVE_PRESIDENT) {
            throw new IllegalStateException("Not in legislative president phase");
        }
        if (!playerId.equals(state.getCurrentPresidentId())) {
            throw new IllegalStateException("You are not the President");
        }

        legislativeService.presidentDiscard(state, discardIndex);
        stateMachine.transitionTo(state, GamePhase.LEGISLATIVE_CHANCELLOR);

        broadcastService.broadcastGameState(state);
    }

    /**
     * Chancellor enacts a policy.
     */
    public void chancellorEnact(String roomCode, String playerId, int enactIndex) {
        GameState state = lobbyService.getRoom(roomCode);

        if (state.getPhase() != GamePhase.LEGISLATIVE_CHANCELLOR) {
            throw new IllegalStateException("Not in legislative chancellor phase");
        }
        if (!playerId.equals(state.getCurrentChancellorId())) {
            throw new IllegalStateException("You are not the Chancellor");
        }

        PolicyType enacted = legislativeService.chancellorEnact(state, enactIndex);
        handlePolicyEnacted(state, enacted);
    }

    /**
     * Chancellor requests a veto.
     */
    public void requestVeto(String roomCode, String playerId) {
        GameState state = lobbyService.getRoom(roomCode);

        if (!state.isVetoUnlocked()) {
            throw new IllegalStateException("Veto power is not unlocked");
        }
        if (!playerId.equals(state.getCurrentChancellorId())) {
            throw new IllegalStateException("Only the Chancellor can request a veto");
        }

        stateMachine.transitionTo(state, GamePhase.VETO_REQUESTED);
        state.addEvent("VETO", state.getPlayer(playerId).getName() + " requested a VETO!");

        broadcastService.broadcastGameState(state);
    }

    /**
     * President responds to a veto request.
     */
    public void respondVeto(String roomCode, String playerId, boolean approve) {
        GameState state = lobbyService.getRoom(roomCode);

        if (state.getPhase() != GamePhase.VETO_REQUESTED) {
            throw new IllegalStateException("No veto pending");
        }
        if (!playerId.equals(state.getCurrentPresidentId())) {
            throw new IllegalStateException("Only the President can respond to a veto");
        }

        if (approve) {
            // Veto approved: discard all policies, count as failed election
            state.setChancellorHand(null);
            state.addEvent("VETO", "Veto APPROVED! All policies discarded.");

            boolean chaos = stateMachine.electionFailed(state);
            if (chaos) {
                handleChaos(state);
            } else {
                // Update term limits before starting next election
                state.setPreviousPresidentId(state.getCurrentPresidentId());
                state.setPreviousChancellorId(state.getCurrentChancellorId());
                stateMachine.startElection(state);
                broadcastService.broadcastGameState(state);
            }
        } else {
            // Veto rejected: chancellor must enact
            state.addEvent("VETO", "Veto REJECTED! Chancellor must enact a policy.");
            stateMachine.transitionTo(state, GamePhase.LEGISLATIVE_CHANCELLOR);

            // Re-send the hand to chancellor
            GameState.PlayerState chancellor = state.getPlayer(state.getCurrentChancellorId());
            broadcastService.sendPrivateMessage(chancellor.getPlayerId(),
                    PrivateMessageResponse.builder()
                            .type("CHANCELLOR_HAND")
                            .policies(state.getChancellorHand().stream()
                                    .map(PolicyType::name)
                                    .toList())
                            .build());

            broadcastService.broadcastGameState(state);
        }
    }

    /**
     * Execute an executive action.
     */
    public void executeAction(String roomCode, String playerId, String action, String targetId) {
        GameState state = lobbyService.getRoom(roomCode);

        if (state.getPhase() != GamePhase.EXECUTIVE_ACTION) {
            throw new IllegalStateException("Not in executive action phase");
        }
        if (!playerId.equals(state.getCurrentPresidentId())) {
            throw new IllegalStateException("Only the President can perform executive actions");
        }

        ExecutiveAction expectedAction = state.getPendingExecutiveAction();
        ExecutiveAction requestedAction = ExecutiveAction.valueOf(action.toUpperCase());

        if (expectedAction != requestedAction) {
            throw new IllegalStateException("Expected action: " + expectedAction + ", got: " + requestedAction);
        }

        switch (requestedAction) {
            case INVESTIGATE_LOYALTY -> {
                executiveActionService.investigateLoyalty(state, playerId, targetId);
                afterExecutiveAction(state);
            }
            case SPECIAL_ELECTION -> {
                executiveActionService.callSpecialElection(state, playerId, targetId);
                // Special election: start new election with the chosen candidate
                state.setPreviousPresidentId(state.getCurrentPresidentId());
                state.setPreviousChancellorId(state.getCurrentChancellorId());
                state.setChancellorNomineeId(null);
                state.setCurrentChancellorId(null);
                state.getPendingVotes().clear();
                state.setPendingExecutiveAction(ExecutiveAction.NONE);
                stateMachine.transitionTo(state, GamePhase.ELECTION_NOMINATION);
                state.addEvent("ELECTION", state.getPlayer(state.getCurrentPresidentId()).getName()
                        + " is the Presidential Candidate (Special Election).");
                broadcastService.broadcastGameState(state);
            }
            case POLICY_PEEK -> {
                executiveActionService.policyPeek(state, playerId);
                afterExecutiveAction(state);
            }
            case EXECUTION -> {
                boolean gameOver = executiveActionService.executePlayer(state, playerId, targetId);
                if (gameOver) {
                    broadcastService.broadcastGameState(state);
                } else {
                    afterExecutiveAction(state);
                }
            }
            default -> throw new IllegalStateException("Unknown executive action: " + requestedAction);
        }
    }

    /**
     * Handle player disconnection.
     */
    public void handleDisconnect(String sessionId) {
        for (GameState state : lobbyService.getActiveGames().values()) {
            for (GameState.PlayerState player : state.getPlayers()) {
                if (sessionId.equals(player.getSessionId())) {
                    player.setConnected(false);
                    player.setDisconnectTime(System.currentTimeMillis());
                    log.info("Room {}: {} disconnected", state.getRoomCode(), player.getName());
                    broadcastService.broadcastGameState(state);
                    return;
                }
            }
        }
    }

    // ─── Private helpers ──────────────────────────────────────────

    private void handlePolicyEnacted(GameState state, PolicyType policy) {
        ExecutiveAction action = stateMachine.handlePolicyEnacted(state, policy);

        if (state.getPhase() == GamePhase.GAME_OVER) {
            broadcastService.broadcastGameState(state);
            return;
        }

        // Update term limits
        state.setPreviousPresidentId(state.getCurrentPresidentId());
        state.setPreviousChancellorId(state.getCurrentChancellorId());

        if (action != ExecutiveAction.NONE) {
            // Executive action required
            state.setPendingExecutiveAction(action);
            stateMachine.transitionTo(state, GamePhase.EXECUTIVE_ACTION);
            state.addEvent("EXECUTIVE", "President " + state.getPlayer(state.getCurrentPresidentId()).getName()
                    + " must perform: " + action.name().replace("_", " "));
            broadcastService.broadcastGameState(state);
        } else {
            // No action: start next election
            state.setPendingExecutiveAction(ExecutiveAction.NONE);
            stateMachine.startElection(state);
            broadcastService.broadcastGameState(state);
        }
    }

    private void handleChaos(GameState state) {
        PolicyType chaosPolicy = legislativeService.chaosEnact(state);
        ExecutiveAction action = stateMachine.handlePolicyEnacted(state, chaosPolicy);

        if (state.getPhase() == GamePhase.GAME_OVER) {
            broadcastService.broadcastGameState(state);
            return;
        }

        // Chaos doesn't trigger executive actions
        // Start next election
        state.setPendingExecutiveAction(ExecutiveAction.NONE);
        stateMachine.startElection(state);
        broadcastService.broadcastGameState(state);
    }

    private void afterExecutiveAction(GameState state) {
        state.setPendingExecutiveAction(ExecutiveAction.NONE);
        state.setPreviousPresidentId(state.getCurrentPresidentId());
        state.setPreviousChancellorId(state.getCurrentChancellorId());
        stateMachine.startElection(state);
        broadcastService.broadcastGameState(state);
    }
}
