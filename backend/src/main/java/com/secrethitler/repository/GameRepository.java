package com.secrethitler.repository;

import com.secrethitler.model.entity.Game;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface GameRepository extends JpaRepository<Game, Long> {
    Optional<Game> findByRoomCode(String roomCode);
    boolean existsByRoomCode(String roomCode);
}
