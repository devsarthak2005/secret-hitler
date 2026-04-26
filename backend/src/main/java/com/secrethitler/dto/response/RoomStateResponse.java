package com.secrethitler.dto.response;

import lombok.*;

import java.util.List;

@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class RoomStateResponse {
    private String roomCode;
    private String phase;
    private String hostPlayerId;
    private List<PlayerInfo> players;
    private boolean canStart;

    @Getter @Setter
    @NoArgsConstructor @AllArgsConstructor
    @Builder
    public static class PlayerInfo {
        private String playerId;
        private String name;
        private boolean ready;
        private boolean isHost;
        private boolean connected;
    }
}
