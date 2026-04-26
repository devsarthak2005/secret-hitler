package com.secrethitler.dto.response;

import lombok.*;

import java.util.List;

@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class RoleRevealResponse {
    private String type; // "ROLE_REVEAL"
    private String role;
    private String party;
    private List<TeammateInfo> teammates;

    @Getter @Setter
    @NoArgsConstructor @AllArgsConstructor
    @Builder
    public static class TeammateInfo {
        private String playerId;
        private String name;
        private String role;
    }
}
