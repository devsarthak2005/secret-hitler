import { Client, type IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

type MessageHandler = (body: unknown) => void;

class WebSocketService {
  private client: Client | null = null;
  private subscriptions: Map<string, { id: string; unsubscribe: () => void }> = new Map();
  private connectPromise: Promise<void> | null = null;

  connect(): Promise<void> {
    if (this.connectPromise) return this.connectPromise;

    this.connectPromise = new Promise((resolve, reject) => {
      this.client = new Client({
        webSocketFactory: () => new SockJS('/ws'),
        reconnectDelay: 5000,
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,
        debug: (str) => {
          if (import.meta.env.DEV) {
            console.debug('[STOMP]', str);
          }
        },
        onConnect: () => {
          console.log('WebSocket connected');
          resolve();
        },
        onStompError: (frame) => {
          console.error('STOMP error:', frame);
          reject(new Error('WebSocket connection failed'));
        },
        onDisconnect: () => {
          console.log('WebSocket disconnected');
          this.connectPromise = null;
        },
      });

      this.client.activate();
    });

    return this.connectPromise;
  }

  subscribe(destination: string, handler: MessageHandler): string {
    if (!this.client || !this.client.connected) {
      console.warn('WebSocket not connected, cannot subscribe to', destination);
      return '';
    }

    // Unsubscribe existing subscription to same destination
    if (this.subscriptions.has(destination)) {
      this.subscriptions.get(destination)!.unsubscribe();
    }

    const sub = this.client.subscribe(destination, (message: IMessage) => {
      try {
        const body = JSON.parse(message.body);
        handler(body);
      } catch {
        handler(message.body);
      }
    });

    this.subscriptions.set(destination, sub);
    return sub.id;
  }

  unsubscribe(destination: string): void {
    const sub = this.subscriptions.get(destination);
    if (sub) {
      sub.unsubscribe();
      this.subscriptions.delete(destination);
    }
  }

  send(destination: string, body: unknown): void {
    if (!this.client || !this.client.connected) {
      console.warn('WebSocket not connected, cannot send to', destination);
      return;
    }
    this.client.publish({
      destination,
      body: JSON.stringify(body),
    });
  }

  disconnect(): void {
    this.subscriptions.forEach((sub) => sub.unsubscribe());
    this.subscriptions.clear();
    if (this.client) {
      this.client.deactivate();
      this.client = null;
    }
    this.connectPromise = null;
  }

  get sessionId(): string | undefined {
    // SockJS includes session ID in the URL
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ws = (this.client as any)?._stompHandler?._webSocket;
    if (ws && ws.url) {
      const parts = ws.url.split('/');
      return parts[parts.length - 2];
    }
    return undefined;
  }

  get isConnected(): boolean {
    return this.client?.connected ?? false;
  }
}

export const wsService = new WebSocketService();
