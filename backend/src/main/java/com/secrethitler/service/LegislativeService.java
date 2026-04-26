package com.secrethitler.service;

import com.secrethitler.dto.response.PrivateMessageResponse;
import com.secrethitler.model.enums.PolicyType;
import com.secrethitler.model.game.GameState;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class LegislativeService {

    private final GameBroadcastService broadcastService;

    /**
     * Draw 3 policies for the president.
     */
    public List<PolicyType> drawForPresident(GameState state) {
        List<PolicyType> hand = state.getPolicyDeck().draw(3);
        state.setPresidentHand(hand);

        log.info("Room {}: President drew {}", state.getRoomCode(),
                hand.stream().map(PolicyType::name).collect(Collectors.joining(", ")));

        // Send private message to president
        GameState.PlayerState president = state.getPlayer(state.getCurrentPresidentId());
        broadcastService.sendPrivateMessage(president.getPlayerId(),
                PrivateMessageResponse.builder()
                        .type("POLICY_DRAW")
                        .policies(hand.stream().map(PolicyType::name).collect(Collectors.toList()))
                        .build());

        return hand;
    }

    /**
     * President discards one policy and passes 2 to chancellor.
     */
    public void presidentDiscard(GameState state, int discardIndex) {
        List<PolicyType> hand = state.getPresidentHand();
        if (hand == null || discardIndex < 0 || discardIndex >= hand.size()) {
            throw new IllegalStateException("Invalid discard index");
        }

        PolicyType discarded = hand.remove(discardIndex);
        state.getPolicyDeck().discard(discarded);
        state.setChancellorHand(hand);
        state.setPresidentHand(null);

        log.info("Room {}: President discarded {}", state.getRoomCode(), discarded);

        // Send remaining cards to chancellor privately
        GameState.PlayerState chancellor = state.getPlayer(state.getCurrentChancellorId());
        broadcastService.sendPrivateMessage(chancellor.getPlayerId(),
                PrivateMessageResponse.builder()
                        .type("CHANCELLOR_HAND")
                        .policies(hand.stream().map(PolicyType::name).collect(Collectors.toList()))
                        .build());
    }

    /**
     * Chancellor enacts a policy.
     * @return the enacted policy type
     */
    public PolicyType chancellorEnact(GameState state, int enactIndex) {
        List<PolicyType> hand = state.getChancellorHand();
        if (hand == null || enactIndex < 0 || enactIndex >= hand.size()) {
            throw new IllegalStateException("Invalid enact index");
        }

        PolicyType enacted = hand.get(enactIndex);
        // Discard the other card
        for (int i = 0; i < hand.size(); i++) {
            if (i != enactIndex) {
                state.getPolicyDeck().discard(hand.get(i));
            }
        }
        state.setChancellorHand(null);

        log.info("Room {}: Chancellor enacted {}", state.getRoomCode(), enacted);

        return enacted;
    }

    /**
     * Handle chaos: auto-enact the top policy from the deck.
     * @return the enacted policy type
     */
    public PolicyType chaosEnact(GameState state) {
        PolicyType topPolicy = state.getPolicyDeck().drawOne();
        if (topPolicy == null) {
            throw new IllegalStateException("Policy deck is empty");
        }

        state.addEvent("CHAOS", "⚡ 3 failed elections! Top policy enacted automatically.");
        state.getElectionTracker().reset();
        // Reset term limits on chaos
        state.setPreviousPresidentId(null);
        state.setPreviousChancellorId(null);

        log.info("Room {}: Chaos enacted {}", state.getRoomCode(), topPolicy);
        return topPolicy;
    }
}
