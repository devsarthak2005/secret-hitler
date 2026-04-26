package com.secrethitler.dto.response;

import lombok.*;

import java.util.List;
import java.util.Map;

@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class VoteResultResponse {
    private String type; // "VOTE_RESULT"
    private Map<String, String> votes; // playerId -> JA/NEIN
    private boolean passed;
    private int jaCount;
    private int neinCount;
}
