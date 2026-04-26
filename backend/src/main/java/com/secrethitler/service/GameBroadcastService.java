package com.secrethitler.service;

import com.secrethitler.dto.response.*;
import com.secrethitler.model.enums.GamePhase;
import com.secrethitler.model.game.GameState;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Handles all WebSocket broadcasts. Ensures private info 
 * is only sent to the relevant player.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class GameBroadcastService {

    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Send per-player filtered game state to all connected players.
     */
    public void broadcastGameState(GameState state) {
        for (GameState.PlayerState player : state.getPlayers()) {
            if (!player.isConnected()) continue;

            GameStateResponse response = buildGameStateForPlayer(state, player);
            messagingTemplate.convertAndSend(
                    "/topic/player/" + player.getPlayerId() + "/game-state",
                    response
            );
        }
    }

    /**
     * Broadcast lobby/room state to all players in the room.
     */
    public void broadcastRoomState(GameState state) {
        RoomStateResponse response = buildRoomState(state);
        messagingTemplate.convertAndSend(
                "/topic/room/" + state.getRoomCode() + "/lobby",
                response
        );
    }

    /**
     * Send a private message to a specific player.
     * We pass the playerId instead of sessionId to avoid Spring Principal issues.
     */
    public void sendPrivateMessage(String playerId, Object payload) {
        messagingTemplate.convertAndSend(
                "/topic/player/" + playerId + "/private",
                payload
        );
    }

    /**
     * Broadcast vote results to all players.
     */
    public void broadcastVoteResult(GameState state, VoteResultResponse result) {
        messagingTemplate.convertAndSend(
                "/topic/room/" + state.getRoomCode() + "/votes",
                result
        );
    }

    /**
     * Broadcast a chat message to all players.
     */
    public void broadcastChat(String roomCode, ChatMessageResponse message) {
        messagingTemplate.convertAndSend(
                "/topic/room/" + roomCode + "/chat",
                message
        );
    }

    /**
     * Broadcast a generic event notification.
     */
    public void broadcastEvent(String roomCode, Object event) {
        messagingTemplate.convertAndSend(
                "/topic/room/" + roomCode + "/events",
                event
        );
    }

    // ─── Private builders ──────────────────────────────────────────

    private GameStateResponse buildGameStateForPlayer(GameState state, GameState.PlayerState viewer) {
        boolean isGameOver = state.getPhase() == GamePhase.GAME_OVER;

        List<GameStateResponse.PublicPlayerInfo> playerInfos = state.getPlayers().stream()
                .map(p -> GameStateResponse.PublicPlayerInfo.builder()
                        .playerId(p.getPlayerId())
                        .name(p.getName())
                        .alive(p.isAlive())
                        .connected(p.isConnected())
                        .hasVoted(state.getPendingVotes().containsKey(p.getPlayerId()))
                        .seatOrder(p.getSeatOrder())
                        .isPresident(p.getPlayerId().equals(state.getCurrentPresidentId()))
                        .isChancellor(p.getPlayerId().equals(state.getCurrentChancellorId()))
                        .isNominee(p.getPlayerId().equals(state.getChancellorNomineeId()))
                        .isTermLimited(state.isTermLimited(p.getPlayerId()))
                        // Only reveal roles after game over
                        .role(isGameOver ? p.getRole().name() : null)
                        .party(isGameOver ? p.getParty().name() : null)
                        .build())
                .collect(Collectors.toList());

        List<GameStateResponse.GameEventInfo> events = state.getEventLog().stream()
                .filter(e -> "PUBLIC".equals(e.getVisibility()) ||
                        (viewer.getPlayerId().equals(e.getTargetPlayerId())))
                .map(e -> GameStateResponse.GameEventInfo.builder()
                        .type(e.getType())
                        .description(e.getDescription())
                        .timestamp(e.getTimestamp())
                        .build())
                .collect(Collectors.toList());

        return GameStateResponse.builder()
                .roomCode(state.getRoomCode())
                .phase(state.getPhase().name())
                .liberalPolicies(state.getLiberalPolicies())
                .fascistPolicies(state.getFascistPolicies())
                .electionTracker(state.getElectionTracker().getFailedElections())
                .deckSize(state.getPolicyDeck().drawPileSize())
                .discardSize(state.getPolicyDeck().discardPileSize())
                .vetoUnlocked(state.isVetoUnlocked())
                .currentPresidentId(state.getCurrentPresidentId())
                .chancellorNomineeId(state.getChancellorNomineeId())
                .currentChancellorId(state.getCurrentChancellorId())
                .previousPresidentId(state.getPreviousPresidentId())
                .previousChancellorId(state.getPreviousChancellorId())
                .players(playerInfos)
                .myPlayerId(viewer.getPlayerId())
                .myRole(viewer.getRole() != null ? viewer.getRole().name() : null)
                .myParty(viewer.getParty() != null ? viewer.getParty().name() : null)
                .pendingExecutiveAction(state.getPendingExecutiveAction().name())
                .winningSide(state.getWinningSide())
                .events(events)
                .build();
    }

    private RoomStateResponse buildRoomState(GameState state) {
        List<RoomStateResponse.PlayerInfo> playerInfos = state.getPlayers().stream()
                .map(p -> RoomStateResponse.PlayerInfo.builder()
                        .playerId(p.getPlayerId())
                        .name(p.getName())
                        .ready(p.isReady())
                        .isHost(p.getPlayerId().equals(state.getHostPlayerId()))
                        .connected(p.isConnected())
                        .build())
                .collect(Collectors.toList());

        boolean canStart = state.getPlayers().size() >= 5
                && state.getPlayers().size() <= 10
                && state.getPlayers().stream().allMatch(GameState.PlayerState::isReady);

        return RoomStateResponse.builder()
                .roomCode(state.getRoomCode())
                .phase(state.getPhase().name())
                .hostPlayerId(state.getHostPlayerId())
                .players(playerInfos)
                .canStart(canStart)
                .build();
    }
}
