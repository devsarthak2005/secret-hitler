package com.secrethitler.model.entity;

import com.secrethitler.model.enums.Party;
import com.secrethitler.model.enums.Role;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "players")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Player {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "game_id", nullable = false)
    private Game game;

    @Column(nullable = false)
    private String playerId;

    @Column(nullable = false)
    private String name;

    @Column
    private String sessionId;

    @Enumerated(EnumType.STRING)
    private Role role;

    @Enumerated(EnumType.STRING)
    private Party party;

    @Column(nullable = false)
    @Builder.Default
    private boolean alive = true;

    @Column(nullable = false)
    @Builder.Default
    private boolean connected = true;

    @Column(nullable = false)
    private int seatOrder;
}
