package com.secrethitler.service;

import com.secrethitler.dto.response.PrivateMessageResponse;
import com.secrethitler.model.enums.ExecutiveAction;
import com.secrethitler.model.enums.PolicyType;
import com.secrethitler.model.enums.Role;
import com.secrethitler.model.game.GameState;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ExecutiveActionService {

    private final GameBroadcastService broadcastService;

    /**
     * Investigate a player's party loyalty. Result is sent privately to the president.
     */
    public void investigateLoyalty(GameState state, String presidentId, String targetId) {
        validatePresident(state, presidentId);

        if (state.getInvestigatedPlayers().contains(targetId)) {
            throw new IllegalStateException("This player has already been investigated");
        }

        GameState.PlayerState target = state.getPlayer(targetId);
        if (target == null || !target.isAlive()) {
            throw new IllegalStateException("Invalid target player");
        }

        state.getInvestigatedPlayers().add(targetId);

        // Send result privately to president
        GameState.PlayerState president = state.getPlayer(presidentId);
        broadcastService.sendPrivateMessage(president.getPlayerId(),
                PrivateMessageResponse.builder()
                        .type("INVESTIGATE_RESULT")
                        .targetPlayerId(targetId)
                        .targetPlayerName(target.getName())
                        .targetParty(target.getParty().name())
                        .build());

        state.addEvent("EXECUTIVE", president.getName()
                + " investigated " + target.getName() + "'s party loyalty.");

        log.info("Room {}: {} investigated {} → {}", state.getRoomCode(),
                president.getName(), target.getName(), target.getParty());
    }

    /**
     * Call a special election: president picks the next presidential candidate.
     */
    public void callSpecialElection(GameState state, String presidentId, String targetId) {
        validatePresident(state, presidentId);

        GameState.PlayerState target = state.getPlayer(targetId);
        if (target == null || !target.isAlive() || target.getPlayerId().equals(presidentId)) {
            throw new IllegalStateException("Invalid target player for special election");
        }

        // Remember the current position to return to after special election
        state.setSpecialElectionActive(true);
        state.setSpecialElectionReturnIndex(state.getPresidentialCandidateIndex());

        // Set the target as the next president
        state.setCurrentPresidentId(targetId);
        // Update the index to the target's position
        for (int i = 0; i < state.getPlayers().size(); i++) {
            if (state.getPlayers().get(i).getPlayerId().equals(targetId)) {
                state.setPresidentialCandidateIndex(i);
                break;
            }
        }

        state.addEvent("EXECUTIVE", state.getPlayer(presidentId).getName()
                + " called a Special Election. " + target.getName() + " is the next Presidential Candidate.");

        log.info("Room {}: Special election → {}", state.getRoomCode(), target.getName());
    }

    /**
     * President peeks at the top 3 policies. Sent privately.
     */
    public void policyPeek(GameState state, String presidentId) {
        validatePresident(state, presidentId);

        List<PolicyType> topCards = state.getPolicyDeck().peek(3);

        GameState.PlayerState president = state.getPlayer(presidentId);
        broadcastService.sendPrivateMessage(president.getPlayerId(),
                PrivateMessageResponse.builder()
                        .type("POLICY_PEEK")
                        .policies(topCards.stream().map(PolicyType::name).collect(Collectors.toList()))
                        .build());

        state.addEvent("EXECUTIVE", president.getName() + " peeked at the top 3 policies.");

        log.info("Room {}: {} peeked at top policies: {}", state.getRoomCode(),
                president.getName(), topCards);
    }

    /**
     * Execute a player. If Hitler is executed, liberals win.
     * @return true if the game is over (Hitler was executed)
     */
    public boolean executePlayer(GameState state, String presidentId, String targetId) {
        validatePresident(state, presidentId);

        GameState.PlayerState target = state.getPlayer(targetId);
        if (target == null || !target.isAlive() || target.getPlayerId().equals(presidentId)) {
            throw new IllegalStateException("Invalid target player for execution");
        }

        target.setAlive(false);
        state.addEvent("EXECUTION", "💀 " + state.getPlayer(presidentId).getName()
                + " executed " + target.getName() + "!");

        log.info("Room {}: {} executed {}", state.getRoomCode(),
                state.getPlayer(presidentId).getName(), target.getName());

        // Check if Hitler was executed → Liberals win
        if (target.getRole() == Role.HITLER) {
            state.setWinningSide("LIBERAL");
            state.setPhase(com.secrethitler.model.enums.GamePhase.GAME_OVER);
            state.addEvent("GAME_OVER", "🔵 LIBERALS WIN! Hitler (" + target.getName() + ") was executed!");
            return true;
        }

        return false;
    }

    private void validatePresident(GameState state, String playerId) {
        if (!playerId.equals(state.getCurrentPresidentId())) {
            throw new IllegalStateException("Only the President can perform executive actions");
        }
    }
}
