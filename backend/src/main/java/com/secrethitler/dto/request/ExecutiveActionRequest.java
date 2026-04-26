package com.secrethitler.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class ExecutiveActionRequest {
    private String action; // INVESTIGATE, SPECIAL_ELECTION, EXECUTION, POLICY_PEEK
    private String targetPlayerId;
}
