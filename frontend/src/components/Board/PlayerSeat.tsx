import type { Player } from '../../types/game';

interface Props {
  player: Player;
  isMe: boolean;
  selectable: boolean;
  actionLabel: string;
  onSelect: () => void;
  showRole: boolean;
  recentlyExecuted: boolean;
}

export default function PlayerSeat({ player, isMe, selectable, actionLabel, onSelect, showRole, recentlyExecuted }: Props) {
  const roleClass = showRole
    ? player.role === 'LIBERAL'
      ? 'role-liberal'
      : player.role === 'HITLER'
        ? 'role-hitler'
        : 'role-fascist'
    : '';

  const seatClass = [
    'player-seat',
    player.alive ? 'alive-seat' : '',
    player.isPresident ? 'president' : '',
    player.isChancellor ? 'chancellor' : '',
    player.isNominee ? 'nominee' : '',
    !player.alive ? 'dead' : '',
    selectable ? 'selectable' : '',
    recentlyExecuted ? 'recently-executed' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const avatarClass = [
    'seat-avatar',
    !player.alive
      ? 'bg-gray-800 border-gray-600'
      : player.isPresident
        ? 'bg-gold/20 border-gold'
        : player.isChancellor
          ? 'bg-purple-500/20 border-purple-500'
          : 'bg-bg-glass border-border',
    (player.isPresident || player.isChancellor || player.isNominee) && player.alive ? 'turn-active' : '',
  ].join(' ');

  return (
    <div
      className={seatClass}
      data-player-id={player.playerId}
      onClick={selectable ? onSelect : undefined}
      style={isMe ? { boxShadow: '0 0 0 2px rgba(212, 168, 67, 0.3)' } : undefined}
    >
      {/* Avatar */}
      <div className={avatarClass}>
        {!player.alive ? '💀' : player.name.charAt(0).toUpperCase()}
        {player.alive && <span className="status-dot" aria-hidden="true" />}
        {recentlyExecuted && <span className="avatar-crack" aria-hidden="true" />}
      </div>

      {/* Name */}
      <span className={`seat-name-card text-xs font-medium text-center truncate max-w-[80px] ${
        isMe ? 'text-gold' : 'text-text-primary'
      } ${!player.connected ? 'opacity-50' : ''}`}>
        {player.name}
      </span>

      {player.alive && (
        <div className="seat-actions" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="seat-action-btn"
            disabled={!selectable}
            onClick={selectable ? onSelect : undefined}
          >
            {actionLabel}
          </button>
          <button type="button" className="seat-action-btn ghost" disabled>
            Profile
          </button>
        </div>
      )}

      {recentlyExecuted && <div className="executed-stamp">EXECUTED</div>}

      {/* Badges */}
      <div className="flex gap-1 text-xs">
        {player.isPresident && <span title="President">🎩</span>}
        {player.isChancellor && <span title="Chancellor">📜</span>}
        {player.isNominee && !player.isChancellor && <span title="Nominee">🗳️</span>}
        {player.hasVoted && <span title="Voted" className="text-success">✓</span>}
        {!player.connected && player.alive && <span title="Disconnected">📡</span>}
        {player.isTermLimited && player.alive && (
          <span title="Term Limited" className="text-warning text-[10px]">🚫</span>
        )}
      </div>

      {/* Role reveal (game over) */}
      {showRole && player.role && (
        <span className={`text-[10px] font-bold uppercase tracking-wider ${roleClass}`}>
          {player.role}
        </span>
      )}
    </div>
  );
}
