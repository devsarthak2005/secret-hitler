package com.secrethitler.dto.response;

import lombok.*;

import java.util.List;

@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class PrivateMessageResponse {
    private String type;
    // For POLICY_DRAW / POLICY_PEEK
    private List<String> policies;
    // For INVESTIGATE_RESULT
    private String targetPlayerId;
    private String targetPlayerName;
    private String targetParty;
    // Generic message
    private String message;
}
