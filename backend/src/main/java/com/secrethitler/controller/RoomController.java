package com.secrethitler.controller;

import com.secrethitler.dto.request.CreateRoomRequest;
import com.secrethitler.dto.request.JoinRoomRequest;
import com.secrethitler.dto.response.RoomStateResponse;
import com.secrethitler.model.game.GameState;
import com.secrethitler.service.GameBroadcastService;
import com.secrethitler.service.GameService;
import com.secrethitler.service.LobbyService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/rooms")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class RoomController {

    private final LobbyService lobbyService;
    private final GameService gameService;
    private final GameBroadcastService broadcastService;

    @PostMapping
    public ResponseEntity<Map<String, String>> createRoom(@Valid @RequestBody CreateRoomRequest request) {
        GameState state = lobbyService.createRoom(request.getPlayerName());
        broadcastService.broadcastRoomState(state);

        return ResponseEntity.ok(Map.of(
                "roomCode", state.getRoomCode(),
                "playerId", state.getHostPlayerId()
        ));
    }

    @PostMapping("/{code}/join")
    public ResponseEntity<Map<String, String>> joinRoom(
            @PathVariable String code,
            @Valid @RequestBody JoinRoomRequest request) {
        GameState.PlayerState player = lobbyService.joinRoom(code.toUpperCase(), request.getPlayerName());
        GameState state = lobbyService.getRoom(code);
        broadcastService.broadcastRoomState(state);

        return ResponseEntity.ok(Map.of(
                "playerId", player.getPlayerId(),
                "roomCode", state.getRoomCode()
        ));
    }

    @DeleteMapping("/{code}/leave")
    public ResponseEntity<Void> leaveRoom(
            @PathVariable String code,
            @RequestParam String playerId) {
        lobbyService.leaveRoom(code.toUpperCase(), playerId);
        if (lobbyService.roomExists(code.toUpperCase())) {
            GameState state = lobbyService.getRoom(code);
            broadcastService.broadcastRoomState(state);
        }
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{code}/kick/{targetId}")
    public ResponseEntity<Void> kickPlayer(
            @PathVariable String code,
            @PathVariable String targetId,
            @RequestParam String hostId) {
        lobbyService.kickPlayer(code.toUpperCase(), hostId, targetId);
        GameState state = lobbyService.getRoom(code);
        broadcastService.broadcastRoomState(state);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{code}/ready")
    public ResponseEntity<Void> toggleReady(
            @PathVariable String code,
            @RequestParam String playerId) {
        lobbyService.toggleReady(code.toUpperCase(), playerId);
        GameState state = lobbyService.getRoom(code);
        broadcastService.broadcastRoomState(state);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{code}/start")
    public ResponseEntity<Void> startGame(
            @PathVariable String code,
            @RequestParam String playerId) {
        gameService.startGame(code.toUpperCase(), playerId);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{code}")
    public ResponseEntity<RoomStateResponse> getRoomState(@PathVariable String code) {
        GameState state = lobbyService.getRoom(code.toUpperCase());
        // Build a basic room state response
        var players = state.getPlayers().stream()
                .map(p -> RoomStateResponse.PlayerInfo.builder()
                        .playerId(p.getPlayerId())
                        .name(p.getName())
                        .ready(p.isReady())
                        .isHost(p.getPlayerId().equals(state.getHostPlayerId()))
                        .connected(p.isConnected())
                        .build())
                .toList();

        RoomStateResponse response = RoomStateResponse.builder()
                .roomCode(state.getRoomCode())
                .phase(state.getPhase().name())
                .hostPlayerId(state.getHostPlayerId())
                .players(players)
                .canStart(lobbyService.canStart(code.toUpperCase()))
                .build();

        return ResponseEntity.ok(response);
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, String>> handleError(IllegalStateException e) {
        return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
    }
}
