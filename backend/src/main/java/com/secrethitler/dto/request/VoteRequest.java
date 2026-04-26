package com.secrethitler.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class VoteRequest {
    private String vote; // "JA" or "NEIN"
}
