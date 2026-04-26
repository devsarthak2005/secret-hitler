package com.secrethitler.model.game;

import com.secrethitler.model.enums.PolicyType;
import lombok.Getter;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Getter
public class PolicyDeck {

    private final List<PolicyType> drawPile;
    private final List<PolicyType> discardPile;

    public PolicyDeck() {
        this.drawPile = new ArrayList<>();
        this.discardPile = new ArrayList<>();
        initializeDeck();
    }

    private void initializeDeck() {
        drawPile.clear();
        discardPile.clear();

        // 6 Liberal + 11 Fascist = 17 total
        for (int i = 0; i < 6; i++) {
            drawPile.add(PolicyType.LIBERAL);
        }
        for (int i = 0; i < 11; i++) {
            drawPile.add(PolicyType.FASCIST);
        }

        shuffle();
    }

    public void shuffle() {
        Collections.shuffle(drawPile);
    }

    public List<PolicyType> draw(int count) {
        checkReshuffle(count);
        List<PolicyType> drawn = new ArrayList<>();
        for (int i = 0; i < count && !drawPile.isEmpty(); i++) {
            drawn.add(drawPile.remove(0));
        }
        return drawn;
    }

    public PolicyType drawOne() {
        checkReshuffle(1);
        if (drawPile.isEmpty()) return null;
        return drawPile.remove(0);
    }

    public void discard(PolicyType policy) {
        discardPile.add(policy);
    }

    public List<PolicyType> peek(int count) {
        checkReshuffle(count);
        int peekCount = Math.min(count, drawPile.size());
        return new ArrayList<>(drawPile.subList(0, peekCount));
    }

    private void checkReshuffle(int neededCards) {
        if (drawPile.size() < neededCards) {
            drawPile.addAll(discardPile);
            discardPile.clear();
            shuffle();
        }
    }

    public int drawPileSize() {
        return drawPile.size();
    }

    public int discardPileSize() {
        return discardPile.size();
    }
}
