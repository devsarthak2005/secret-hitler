package com.secrethitler.service;

import com.secrethitler.model.enums.GamePhase;
import com.secrethitler.model.game.GameState;
import lombok.Getter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
@Slf4j
public class LobbyService {

    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 6;
    private static final SecureRandom random = new SecureRandom();

    @Getter
    private final Map<String, GameState> activeGames = new ConcurrentHashMap<>();

    /**
     * Create a new game room.
     */
    public GameState createRoom(String hostName) {
        String code = generateUniqueCode();
        GameState state = new GameState(code);

        String playerId = generatePlayerId();
        GameState.PlayerState host = new GameState.PlayerState(playerId, hostName, 0);
        host.setReady(true);
        state.getPlayers().add(host);
        state.setHostPlayerId(playerId);

        activeGames.put(code, state);
        log.info("Room {} created by {} (id: {})", code, hostName, playerId);

        return state;
    }

    /**
     * Join an existing room.
     */
    public GameState.PlayerState joinRoom(String code, String playerName) {
        GameState state = getRoom(code);

        if (state.getPhase() != GamePhase.LOBBY) {
            throw new IllegalStateException("Game already started");
        }
        if (state.getPlayers().size() >= 10) {
            throw new IllegalStateException("Room is full (max 10 players)");
        }
        // Check for duplicate names
        boolean nameTaken = state.getPlayers().stream()
                .anyMatch(p -> p.getName().equalsIgnoreCase(playerName));
        if (nameTaken) {
            throw new IllegalStateException("Name already taken in this room");
        }

        String playerId = generatePlayerId();
        int seatOrder = state.getPlayers().size();
        GameState.PlayerState player = new GameState.PlayerState(playerId, playerName, seatOrder);
        state.getPlayers().add(player);

        log.info("Room {}: {} joined (id: {})", code, playerName, playerId);
        return player;
    }

    /**
     * Remove a player from a room.
     */
    public void leaveRoom(String code, String playerId) {
        GameState state = getRoom(code);
        state.getPlayers().removeIf(p -> p.getPlayerId().equals(playerId));

        // If host left, transfer or close
        if (playerId.equals(state.getHostPlayerId())) {
            if (state.getPlayers().isEmpty()) {
                activeGames.remove(code);
                log.info("Room {} closed (empty)", code);
            } else {
                state.setHostPlayerId(state.getPlayers().get(0).getPlayerId());
                log.info("Room {}: Host transferred to {}", code, state.getPlayers().get(0).getName());
            }
        }
    }

    /**
     * Kick a player (host only).
     */
    public void kickPlayer(String code, String hostId, String targetId) {
        GameState state = getRoom(code);
        if (!hostId.equals(state.getHostPlayerId())) {
            throw new IllegalStateException("Only the host can kick players");
        }
        if (hostId.equals(targetId)) {
            throw new IllegalStateException("Cannot kick yourself");
        }
        state.getPlayers().removeIf(p -> p.getPlayerId().equals(targetId));
        log.info("Room {}: Player {} kicked by host", code, targetId);
    }

    /**
     * Toggle a player's ready status.
     */
    public void toggleReady(String code, String playerId) {
        GameState state = getRoom(code);
        GameState.PlayerState player = state.getPlayer(playerId);
        if (player == null) {
            throw new IllegalStateException("Player not found");
        }
        player.setReady(!player.isReady());
        log.info("Room {}: {} is now {}", code, player.getName(), player.isReady() ? "READY" : "NOT READY");
    }

    /**
     * Check if the game can start.
     */
    public boolean canStart(String code) {
        GameState state = getRoom(code);
        return state.getPlayers().size() >= 5
                && state.getPlayers().size() <= 10
                && state.getPlayers().stream().allMatch(GameState.PlayerState::isReady);
    }

    public GameState getRoom(String code) {
        GameState state = activeGames.get(code.toUpperCase());
        if (state == null) {
            throw new IllegalStateException("Room not found: " + code);
        }
        return state;
    }

    public boolean roomExists(String code) {
        return activeGames.containsKey(code.toUpperCase());
    }

    /**
     * Handle player reconnection by session ID.
     */
    public GameState.PlayerState reconnectPlayer(String code, String playerId, String newSessionId) {
        GameState state = getRoom(code);
        GameState.PlayerState player = state.getPlayer(playerId);
        if (player == null) {
            throw new IllegalStateException("Player not found in room");
        }
        player.setSessionId(newSessionId);
        player.setConnected(true);
        player.setDisconnectTime(0);
        log.info("Room {}: {} reconnected", code, player.getName());
        return player;
    }

    // ─── Private helpers ──────────────────────────────────────────

    private String generateUniqueCode() {
        String code;
        do {
            code = generateCode();
        } while (activeGames.containsKey(code));
        return code;
    }

    private String generateCode() {
        StringBuilder sb = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            sb.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
        }
        return sb.toString();
    }

    private String generatePlayerId() {
        return "p_" + Long.toHexString(random.nextLong()).substring(0, 8);
    }
}
