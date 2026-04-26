const API_BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || `Request failed: ${response.status}`);
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return {} as T;
  }
  return response.json();
}

export const api = {
  createRoom: (playerName: string) =>
    request<{ roomCode: string; playerId: string }>('/rooms', {
      method: 'POST',
      body: JSON.stringify({ playerName }),
    }),

  joinRoom: (code: string, playerName: string) =>
    request<{ playerId: string; roomCode: string }>(`/rooms/${code}/join`, {
      method: 'POST',
      body: JSON.stringify({ playerName }),
    }),

  leaveRoom: (code: string, playerId: string) =>
    request<void>(`/rooms/${code}/leave?playerId=${playerId}`, {
      method: 'DELETE',
    }),

  kickPlayer: (code: string, hostId: string, targetId: string) =>
    request<void>(`/rooms/${code}/kick/${targetId}?hostId=${hostId}`, {
      method: 'POST',
    }),

  toggleReady: (code: string, playerId: string) =>
    request<void>(`/rooms/${code}/ready?playerId=${playerId}`, {
      method: 'POST',
    }),

  startGame: (code: string, playerId: string) =>
    request<void>(`/rooms/${code}/start?playerId=${playerId}`, {
      method: 'POST',
    }),

  getRoomState: (code: string) =>
    request<import('../types/game').RoomState>(`/rooms/${code}`),
};
