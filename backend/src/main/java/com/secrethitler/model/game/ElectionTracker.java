package com.secrethitler.model.game;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ElectionTracker {

    private int failedElections = 0;

    /**
     * Increment the failed election counter.
     * @return true if chaos threshold reached (3 failures)
     */
    public boolean increment() {
        failedElections++;
        return failedElections >= 3;
    }

    public void reset() {
        failedElections = 0;
    }

    public boolean isChaos() {
        return failedElections >= 3;
    }
}
