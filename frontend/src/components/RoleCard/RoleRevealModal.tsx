import { useEffect, useMemo, useState } from 'react';
import type { RoleReveal } from '../../types/game';

interface Props {
  reveal: RoleReveal;
  onAcknowledge: () => void;
}

export default function RoleRevealModal({ reveal, onAcknowledge }: Props) {
  const isLiberal = reveal.role === 'LIBERAL';
  const isHitler = reveal.role === 'HITLER';
  const isFascist = reveal.role === 'FASCIST';

  const [envelopeReady, setEnvelopeReady] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [typedRole, setTypedRole] = useState('');
  const [typedParty, setTypedParty] = useState('');
  const [showIcon, setShowIcon] = useState(false);
  const [showAcknowledge, setShowAcknowledge] = useState(false);

  const roleClass = useMemo(() => {
    if (isLiberal) return 'liberal';
    if (isHitler) return 'hitler';
    return 'fascist';
  }, [isHitler, isLiberal]);

  useEffect(() => {
    const id = window.setTimeout(() => setEnvelopeReady(true), 120);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!flipped) return;

    setTypedRole('');
    setTypedParty('');
    setShowIcon(false);
    setShowAcknowledge(false);

    const roleText = reveal.role;
    const partyText = `Party Membership: ${reveal.party}`;
    let roleIndex = 0;

    const roleInterval = window.setInterval(() => {
      roleIndex += 1;
      setTypedRole(roleText.slice(0, roleIndex));
      if (roleIndex >= roleText.length) {
        window.clearInterval(roleInterval);
        setShowIcon(true);

        let partyIndex = 0;
        const partyInterval = window.setInterval(() => {
          partyIndex += 1;
          setTypedParty(partyText.slice(0, partyIndex));
          if (partyIndex >= partyText.length) {
            window.clearInterval(partyInterval);
          }
        }, 24);
      }
    }, 85);

    const acknowledgeId = window.setTimeout(() => {
      setShowAcknowledge(true);
    }, 2000);

    return () => {
      window.clearInterval(roleInterval);
      window.clearTimeout(acknowledgeId);
    };
  }, [flipped, reveal.party, reveal.role]);

  return (
    <div className={`role-reveal-overlay ${isHitler && flipped ? 'hitler-flicker' : ''}`}>
      <div className="role-reveal-spotlight" aria-hidden="true" />

      {flipped && isLiberal && <div className="role-fx liberal" aria-hidden="true" />}
      {flipped && isFascist && <div className="role-fx fascist" aria-hidden="true" />}
      {flipped && isHitler && (
        <>
          <div className="role-fx hitler" aria-hidden="true" />
          <div className="lightning-flash" aria-hidden="true" />
        </>
      )}

      <div className={`role-reveal-shell ${envelopeReady ? 'entered' : ''}`}>
        <div className={`role-card-3d ${flipped ? 'flipped' : ''} ${flipped ? `role-${roleClass}` : ''}`}>
          <div className="card-face card-front">
            <div className="envelope-flap" />
            <div className="wax-seal" />
            <h2 className="envelope-title">Classified Briefing</h2>
            <p className="envelope-subtitle">Only for your eyes</p>

            <button
              id="btn-reveal-role"
              onClick={() => setFlipped(true)}
              className="btn-primary reveal-role-btn"
              disabled={flipped}
            >
              Reveal Your Role
            </button>
          </div>

          <div className="card-face card-back">
            <div className="role-back-content">
            <div className={`role-icon ${showIcon ? 'visible' : ''}`}>
              {isLiberal ? '🕊️' : isHitler ? '👹' : '💀'}
            </div>

            <h1 className={`role-title ${isLiberal ? 'text-liberal' : 'text-fascist'}`} style={{ fontFamily: 'Cinzel, serif' }}>
              {typedRole}
              <span className="typing-cursor">|</span>
            </h1>

            <p className={`role-party ${isLiberal ? 'text-blue-300' : 'text-red-300'}`}>
              {typedParty}
            </p>

            {reveal.teammates && reveal.teammates.length > 0 && (
              <div className="mb-6 p-4 rounded-xl bg-black/30 border border-white/10 w-full">
                <p className="text-sm text-text-secondary mb-3 uppercase tracking-wider">
                  {isFascist ? 'Your Teammates' : 'Fellow Fascists'}
                </p>
                <div className="space-y-2">
                  {reveal.teammates.map((t) => (
                    <div key={t.playerId} className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/5">
                      <span className="font-medium">{t.name}</span>
                      <span className={`text-xs font-bold ${t.role === 'HITLER' ? 'text-fascist' : 'text-red-400'}`}>
                        {t.role}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {isLiberal && (
              <p className="text-blue-300/60 text-sm mb-6 italic">You don't know anyone's role. Trust no one.</p>
            )}

            {isHitler && (!reveal.teammates || reveal.teammates.length === 0) && (
              <p className="text-red-300/60 text-sm mb-6 italic">You don't know who your Fascist allies are. Stay hidden.</p>
            )}

            <div className={`ack-wrap ${showAcknowledge ? 'visible' : ''}`}>
              <button id="btn-acknowledge-role" onClick={onAcknowledge} className="btn-primary w-full">
                I Understand
              </button>
            </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
