package com.secrethitler.controller;

import com.secrethitler.dto.request.*;
import com.secrethitler.dto.response.ChatMessageResponse;
import com.secrethitler.model.game.GameState;
import com.secrethitler.service.GameBroadcastService;
import com.secrethitler.service.GameService;
import com.secrethitler.service.LobbyService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.stereotype.Controller;
import org.springframework.web.socket.messaging.SessionConnectEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Controller
@RequiredArgsConstructor
@Slf4j
public class GameWebSocketController {

    private final GameService gameService;
    private final LobbyService lobbyService;
    private final GameBroadcastService broadcastService;

    // Track session → player mapping for disconnect handling
    private final Map<String, String[]> sessionToPlayer = new ConcurrentHashMap<>(); // sessionId → [roomCode, playerId]

    /**
     * Register a WebSocket session with a room and player.
     */
    @MessageMapping("/room/{code}/register")
    public void registerSession(
            @DestinationVariable String code,
            @Payload Map<String, String> payload,
            SimpMessageHeaderAccessor headerAccessor) {

        String playerId = payload.get("playerId");
        String sessionId = headerAccessor.getSessionId();

        GameState state = lobbyService.getRoom(code);
        GameState.PlayerState player = state.getPlayer(playerId);
        if (player != null) {
            player.setSessionId(sessionId);
            player.setConnected(true);
            sessionToPlayer.put(sessionId, new String[]{code, playerId});

            log.info("Room {}: {} registered with session {}", code, player.getName(), sessionId);

            // Send current game state to this player
            if (state.getPhase() != com.secrethitler.model.enums.GamePhase.LOBBY) {
                broadcastService.broadcastGameState(state);
            } else {
                broadcastService.broadcastRoomState(state);
            }
        }
    }

    /**
     * Player acknowledges their role and is ready to play.
     */
    @MessageMapping("/room/{code}/ready-to-play")
    public void readyToPlay(
            @DestinationVariable String code,
            @Payload Map<String, String> payload) {

        String playerId = payload.get("playerId");
        GameState state = lobbyService.getRoom(code);

        // Track role acknowledgements
        GameState.PlayerState player = state.getPlayer(playerId);
        if (player != null) {
            player.setReady(true);
        }

        // If all players have acknowledged, begin first election
        boolean allReady = state.getPlayers().stream().allMatch(GameState.PlayerState::isReady);
        if (allReady && state.getPhase() == com.secrethitler.model.enums.GamePhase.NIGHT) {
            gameService.beginFirstElection(code);
        }
    }

    @MessageMapping("/room/{code}/nominate")
    public void nominate(
            @DestinationVariable String code,
            @Payload NominateRequest request,
            SimpMessageHeaderAccessor headerAccessor) {

        String playerId = getPlayerIdFromSession(headerAccessor.getSessionId());
        gameService.nominateChancellor(code.toUpperCase(), playerId, request.getTargetPlayerId());
    }

    @MessageMapping("/room/{code}/vote")
    public void vote(
            @DestinationVariable String code,
            @Payload VoteRequest request,
            SimpMessageHeaderAccessor headerAccessor) {

        String playerId = getPlayerIdFromSession(headerAccessor.getSessionId());
        gameService.submitVote(code.toUpperCase(), playerId, request.getVote());
    }

    @MessageMapping("/room/{code}/discard")
    public void discard(
            @DestinationVariable String code,
            @Payload PolicyDiscardRequest request,
            SimpMessageHeaderAccessor headerAccessor) {

        String playerId = getPlayerIdFromSession(headerAccessor.getSessionId());
        gameService.presidentDiscard(code.toUpperCase(), playerId, request.getDiscardIndex());
    }

    @MessageMapping("/room/{code}/enact")
    public void enact(
            @DestinationVariable String code,
            @Payload PolicyDiscardRequest request,
            SimpMessageHeaderAccessor headerAccessor) {

        String playerId = getPlayerIdFromSession(headerAccessor.getSessionId());
        gameService.chancellorEnact(code.toUpperCase(), playerId, request.getDiscardIndex());
    }

    @MessageMapping("/room/{code}/veto-request")
    public void vetoRequest(
            @DestinationVariable String code,
            SimpMessageHeaderAccessor headerAccessor) {

        String playerId = getPlayerIdFromSession(headerAccessor.getSessionId());
        gameService.requestVeto(code.toUpperCase(), playerId);
    }

    @MessageMapping("/room/{code}/veto-response")
    public void vetoResponse(
            @DestinationVariable String code,
            @Payload VetoRequest request,
            SimpMessageHeaderAccessor headerAccessor) {

        String playerId = getPlayerIdFromSession(headerAccessor.getSessionId());
        gameService.respondVeto(code.toUpperCase(), playerId, request.isApprove());
    }

    @MessageMapping("/room/{code}/executive")
    public void executive(
            @DestinationVariable String code,
            @Payload ExecutiveActionRequest request,
            SimpMessageHeaderAccessor headerAccessor) {

        String playerId = getPlayerIdFromSession(headerAccessor.getSessionId());
        gameService.executeAction(code.toUpperCase(), playerId, request.getAction(), request.getTargetPlayerId());
    }

    @MessageMapping("/room/{code}/chat")
    public void chat(
            @DestinationVariable String code,
            @Payload ChatMessageRequest request,
            SimpMessageHeaderAccessor headerAccessor) {

        String playerId = getPlayerIdFromSession(headerAccessor.getSessionId());
        GameState state = lobbyService.getRoom(code);
        GameState.PlayerState player = state.getPlayer(playerId);

        if (player != null && request.getMessage() != null && !request.getMessage().isBlank()) {
            ChatMessageResponse chatMsg = ChatMessageResponse.builder()
                    .playerId(playerId)
                    .playerName(player.getName())
                    .message(request.getMessage().trim())
                    .timestamp(System.currentTimeMillis())
                    .build();
            broadcastService.broadcastChat(code, chatMsg);
        }
    }

    // ─── WebSocket lifecycle events ─────────────────────────────

    @EventListener
    public void handleDisconnect(SessionDisconnectEvent event) {
        String sessionId = event.getSessionId();
        gameService.handleDisconnect(sessionId);
        sessionToPlayer.remove(sessionId);
    }

    // ─── Helper ─────────────────────────────────────────────────

    private String getPlayerIdFromSession(String sessionId) {
        String[] info = sessionToPlayer.get(sessionId);
        if (info == null) {
            throw new IllegalStateException("Session not registered");
        }
        return info[1]; // playerId
    }
}
