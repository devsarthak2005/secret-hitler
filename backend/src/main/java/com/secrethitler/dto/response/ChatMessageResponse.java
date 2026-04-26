package com.secrethitler.dto.response;

import lombok.*;

@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class ChatMessageResponse {
    private String playerId;
    private String playerName;
    private String message;
    private long timestamp;
}
