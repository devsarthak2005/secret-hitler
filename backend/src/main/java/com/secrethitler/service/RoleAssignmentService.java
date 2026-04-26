package com.secrethitler.service;

import com.secrethitler.model.enums.Party;
import com.secrethitler.model.enums.Role;
import com.secrethitler.model.game.GameState;
import com.secrethitler.dto.response.RoleRevealResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@Slf4j
public class RoleAssignmentService {

    /**
     * Official role distribution per player count.
     * Returns [liberals, fascists] (Hitler is always 1, counted separately).
     */
    private int[] getRoleCounts(int playerCount) {
        return switch (playerCount) {
            case 5  -> new int[]{3, 1};  // 3L, 1F + Hitler
            case 6  -> new int[]{4, 1};  // 4L, 1F + Hitler
            case 7  -> new int[]{4, 2};  // 4L, 2F + Hitler
            case 8  -> new int[]{5, 2};  // 5L, 2F + Hitler
            case 9  -> new int[]{5, 3};  // 5L, 3F + Hitler
            case 10 -> new int[]{6, 3};  // 6L, 3F + Hitler
            default -> throw new IllegalArgumentException("Player count must be 5-10, got: " + playerCount);
        };
    }

    /**
     * Assign roles to all players. Modifies player states in place.
     */
    public void assignRoles(GameState state) {
        List<GameState.PlayerState> players = state.getPlayers();
        int playerCount = players.size();
        int[] counts = getRoleCounts(playerCount);
        int liberals = counts[0];
        int fascists = counts[1];

        // Build role list and shuffle
        List<Role> roles = new ArrayList<>();
        for (int i = 0; i < liberals; i++) roles.add(Role.LIBERAL);
        for (int i = 0; i < fascists; i++) roles.add(Role.FASCIST);
        roles.add(Role.HITLER);
        Collections.shuffle(roles);

        // Assign
        for (int i = 0; i < players.size(); i++) {
            GameState.PlayerState player = players.get(i);
            Role role = roles.get(i);
            player.setRole(role);
            player.setParty(role == Role.LIBERAL ? Party.LIBERAL : Party.FASCIST);
        }

        log.info("Roles assigned for room {}: {}", state.getRoomCode(),
                players.stream().map(p -> p.getName() + "=" + p.getRole()).collect(Collectors.joining(", ")));
    }

    /**
     * Build the role reveal message for a specific player.
     * Handles the knowledge rules:
     * - 5-6 players: Hitler knows Fascists
     * - 7+ players: Hitler does NOT know Fascists
     * - Fascists always know each other and Hitler
     */
    public RoleRevealResponse buildRoleReveal(GameState state, GameState.PlayerState player) {
        List<RoleRevealResponse.TeammateInfo> teammates = new ArrayList<>();
        int playerCount = state.getPlayers().size();

        if (player.getRole() == Role.FASCIST) {
            // Regular Fascists see all other Fascists + Hitler
            for (GameState.PlayerState other : state.getPlayers()) {
                if (other.getPlayerId().equals(player.getPlayerId())) continue;
                if (other.getParty() == Party.FASCIST) {
                    teammates.add(RoleRevealResponse.TeammateInfo.builder()
                            .playerId(other.getPlayerId())
                            .name(other.getName())
                            .role(other.getRole().name())
                            .build());
                }
            }
        } else if (player.getRole() == Role.HITLER && playerCount <= 6) {
            // In 5-6 player games, Hitler knows the Fascists
            for (GameState.PlayerState other : state.getPlayers()) {
                if (other.getPlayerId().equals(player.getPlayerId())) continue;
                if (other.getRole() == Role.FASCIST) {
                    teammates.add(RoleRevealResponse.TeammateInfo.builder()
                            .playerId(other.getPlayerId())
                            .name(other.getName())
                            .role(other.getRole().name())
                            .build());
                }
            }
        }
        // Liberals and Hitler (7+ players) see no teammates

        return RoleRevealResponse.builder()
                .type("ROLE_REVEAL")
                .role(player.getRole().name())
                .party(player.getParty().name())
                .teammates(teammates)
                .build();
    }
}
