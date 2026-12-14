// Connexion WebSocket typée : on n'envoie que des ClientMessage, on ne reçoit que des ServerMessage.
import type { ClientMessage, ServerMessage } from '@quiz-arene/shared';

export interface RealtimeConnection {
  send(message: ClientMessage): void;
  close(): void;
}

export function connectRealtime(onMessage: (message: ServerMessage) => void, onClose: () => void): RealtimeConnection {
  const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
  const socket = new WebSocket(`${protocol}://${location.host}/ws`);
  const pending: string[] = [];
  let closedByUs = false;

  socket.addEventListener('open', () => {
    for (const data of pending.splice(0)) socket.send(data);
  });
  socket.addEventListener('message', (event) => {
    onMessage(JSON.parse(String(event.data)) as ServerMessage);
  });
  socket.addEventListener('close', () => {
    if (!closedByUs) onClose();
  });

  return {
    send(message) {
      const data = JSON.stringify(message);
      // Les messages envoyés avant l'ouverture attendent dans une file.
      if (socket.readyState === WebSocket.OPEN) socket.send(data);
      else pending.push(data);
    },
    close() {
      closedByUs = true;
      socket.close();
    },
  };
}
