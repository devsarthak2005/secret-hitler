package com.secrethitler.repository;

import com.secrethitler.model.entity.GameEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GameEventRepository extends JpaRepository<GameEvent, Long> {
    List<GameEvent> findByRoomCodeOrderByTimestampAsc(String roomCode);
    List<GameEvent> findByRoomCodeAndVisibilityOrderByTimestampAsc(String roomCode, String visibility);
}
