package com.secrethitler.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class CreateRoomRequest {

    @NotBlank(message = "Player name is required")
    @Size(min = 2, max = 20, message = "Name must be 2-20 characters")
    private String playerName;
}
