package com.secrethitler.statemachine;

import com.secrethitler.model.enums.ExecutiveAction;
import com.secrethitler.model.enums.GamePhase;
import com.secrethitler.model.enums.PolicyType;
import com.secrethitler.model.game.GameState;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * Manages game phase transitions and determines executive powers
 * based on the fascist board state and player count.
 */
@Component
@Slf4j
public class GameStateMachine {

    /**
     * Transition to the next appropriate phase.
     */
    public void transitionTo(GameState state, GamePhase newPhase) {
        GamePhase oldPhase = state.getPhase();
        state.setPhase(newPhase);
        log.info("Room {}: Phase transition {} → {}", state.getRoomCode(), oldPhase, newPhase);
    }

    /**
     * Start a new election round: advance presidential candidate and set phase.
     */
    public void startElection(GameState state) {
        state.advancePresidentialCandidate();
        state.setChancellorNomineeId(null);
        state.setCurrentChancellorId(null);
        state.getPendingVotes().clear();
        transitionTo(state, GamePhase.ELECTION_NOMINATION);
        state.addEvent("ELECTION", state.getPlayer(state.getCurrentPresidentId()).getName()
                + " is the Presidential Candidate.");
    }

    /**
     * Handle a passed election: set the government and move to legislative.
     */
    public void electionPassed(GameState state) {
        state.setCurrentChancellorId(state.getChancellorNomineeId());
        state.getElectionTracker().reset();
        transitionTo(state, GamePhase.LEGISLATIVE_PRESIDENT);
    }

    /**
     * Handle a failed election: increment tracker, possibly trigger chaos.
     * @return true if chaos was triggered
     */
    public boolean electionFailed(GameState state) {
        boolean chaos = state.getElectionTracker().increment();
        state.addEvent("ELECTION", "Election failed! Failed election tracker: "
                + state.getElectionTracker().getFailedElections() + "/3");

        if (chaos) {
            return true;
        }
        return false;
    }

    /**
     * Determine the executive action triggered by the nth fascist policy.
     */
    public ExecutiveAction getExecutiveAction(GameState state) {
        int fascistPolicies = state.getFascistPolicies();
        int playerCount = state.getPlayers().size();

        if (playerCount <= 6) {
            return switch (fascistPolicies) {
                case 3 -> ExecutiveAction.NONE; // Policy peek equivalent (election tracker power)
                case 4 -> ExecutiveAction.EXECUTION;
                case 5 -> ExecutiveAction.EXECUTION;
                default -> ExecutiveAction.NONE;
            };
        } else if (playerCount <= 8) {
            return switch (fascistPolicies) {
                case 2 -> ExecutiveAction.INVESTIGATE_LOYALTY;
                case 3 -> ExecutiveAction.SPECIAL_ELECTION;
                case 4 -> ExecutiveAction.EXECUTION;
                case 5 -> ExecutiveAction.EXECUTION;
                default -> ExecutiveAction.NONE;
            };
        } else { // 9-10 players
            return switch (fascistPolicies) {
                case 1 -> ExecutiveAction.POLICY_PEEK;
                case 2 -> ExecutiveAction.INVESTIGATE_LOYALTY;
                case 3 -> ExecutiveAction.SPECIAL_ELECTION;
                case 4 -> ExecutiveAction.EXECUTION;
                case 5 -> ExecutiveAction.EXECUTION;
                default -> ExecutiveAction.NONE;
            };
        }
    }

    /**
     * Handle policy enactment and check for win conditions or executive actions.
     * @return the executive action to perform (NONE if no action needed)
     */
    public ExecutiveAction handlePolicyEnacted(GameState state, PolicyType policy) {
        if (policy == PolicyType.LIBERAL) {
            state.setLiberalPolicies(state.getLiberalPolicies() + 1);
            state.addEvent("POLICY", "A LIBERAL policy was enacted! ("
                    + state.getLiberalPolicies() + "/5)");

            // Check liberal win
            if (state.getLiberalPolicies() >= 5) {
                state.setWinningSide("LIBERAL");
                transitionTo(state, GamePhase.GAME_OVER);
                state.addEvent("GAME_OVER", "🔵 LIBERALS WIN! 5 Liberal policies enacted!");
                return ExecutiveAction.NONE;
            }
        } else {
            state.setFascistPolicies(state.getFascistPolicies() + 1);
            state.addEvent("POLICY", "A FASCIST policy was enacted! ("
                    + state.getFascistPolicies() + "/6)");

            // Unlock veto power after 5th fascist policy
            if (state.getFascistPolicies() >= 5) {
                state.setVetoUnlocked(true);
                state.addEvent("VETO", "Veto power is now unlocked!");
            }

            // Check fascist win
            if (state.getFascistPolicies() >= 6) {
                state.setWinningSide("FASCIST");
                transitionTo(state, GamePhase.GAME_OVER);
                state.addEvent("GAME_OVER", "🔴 FASCISTS WIN! 6 Fascist policies enacted!");
                return ExecutiveAction.NONE;
            }

            // Check for executive action
            return getExecutiveAction(state);
        }

        return ExecutiveAction.NONE;
    }

    /**
     * Check if Hitler being elected as Chancellor triggers a fascist win.
     */
    public boolean checkHitlerChancellorWin(GameState state) {
        if (state.getFascistPolicies() >= 3) {
            GameState.PlayerState nominee = state.getPlayer(state.getChancellorNomineeId());
            if (nominee != null && nominee.getRole() == com.secrethitler.model.enums.Role.HITLER) {
                state.setWinningSide("FASCIST");
                transitionTo(state, GamePhase.GAME_OVER);
                state.addEvent("GAME_OVER",
                        "🔴 FASCISTS WIN! Hitler (" + nominee.getName() + ") was elected Chancellor!");
                return true;
            }
        }
        return false;
    }
}
