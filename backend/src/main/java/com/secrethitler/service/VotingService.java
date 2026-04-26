package com.secrethitler.service;

import com.secrethitler.dto.response.VoteResultResponse;
import com.secrethitler.model.enums.Vote;
import com.secrethitler.model.game.GameState;
import com.secrethitler.statemachine.GameStateMachine;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class VotingService {

    private final GameStateMachine stateMachine;
    private final GameBroadcastService broadcastService;

    /**
     * Submit a vote for the current election.
     * @return true if all votes are in and election should be resolved
     */
    public boolean submitVote(GameState state, String playerId, Vote vote) {
        GameState.PlayerState player = state.getPlayer(playerId);
        if (player == null || !player.isAlive()) {
            throw new IllegalStateException("Player not found or dead");
        }

        if (state.getPendingVotes().containsKey(playerId)) {
            throw new IllegalStateException("Already voted");
        }

        state.getPendingVotes().put(playerId, vote);
        log.info("Room {}: {} voted {}", state.getRoomCode(), player.getName(), vote);

        // Check if all alive players have voted
        long aliveCount = state.getAlivePlayerCount();
        return state.getPendingVotes().size() >= aliveCount;
    }

    /**
     * Resolve the election after all votes are in.
     * @return VoteResultResponse with the results
     */
    public VoteResultResponse resolveElection(GameState state) {
        Map<String, Vote> votes = state.getPendingVotes();

        long jaCount = votes.values().stream().filter(v -> v == Vote.JA).count();
        long neinCount = votes.values().stream().filter(v -> v == Vote.NEIN).count();
        boolean passed = jaCount > neinCount; // strict majority

        // Build result
        Map<String, String> voteMap = new HashMap<>();
        votes.forEach((pid, vote) -> voteMap.put(pid, vote.name()));

        VoteResultResponse result = VoteResultResponse.builder()
                .type("VOTE_RESULT")
                .votes(voteMap)
                .passed(passed)
                .jaCount((int) jaCount)
                .neinCount((int) neinCount)
                .build();

        // Build event description
        String voteDetails = votes.entrySet().stream()
                .map(e -> {
                    GameState.PlayerState p = state.getPlayer(e.getKey());
                    return p.getName() + ": " + e.getValue();
                })
                .collect(Collectors.joining(", "));

        state.addEvent("VOTE", "Election " + (passed ? "PASSED" : "FAILED")
                + " (" + jaCount + " Ja / " + neinCount + " Nein) — " + voteDetails);

        // Clear votes
        state.getPendingVotes().clear();

        return result;
    }
}
