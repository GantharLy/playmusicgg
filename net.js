// Salas 1v1 con PeerJS (WebRTC). El servidor público de PeerJS solo presenta a los dos
// móviles; después los datos van directamente de un móvil al otro (en la misma wifi,
// por la red local).

import { CONFIG } from './config.js';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

export function newCode() {
  let s = '';
  for (let i = 0; i < 4; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return s;
}

function peerErrorText(e) {
  switch (e?.type) {
    case 'peer-unavailable': return 'No existe ninguna sala con ese código.';
    case 'network': case 'server-error': case 'socket-error': case 'socket-closed':
      return 'No hay conexión con el servidor de salas. Revisa internet.';
    case 'browser-incompatible': return 'Este navegador no permite conexiones directas (WebRTC).';
    default: return e?.message || 'Error de conexión.';
  }
}

// Crea una sala. handlers: onReady(code), onJoin(), onMessage(msg), onLeave(), onError(text)
export function hostRoom(handlers) {
  let code = newCode();
  let peer = null;
  let conn = null;
  let closed = false;

  function open() {
    peer = new window.Peer(CONFIG.PEER_PREFIX + code);
    peer.on('open', () => handlers.onReady(code));
    peer.on('connection', (c) => {
      if (conn && conn.open) {
        c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); });
        return;
      }
      conn = c;
      c.on('open', () => handlers.onJoin());
      c.on('data', (d) => handlers.onMessage(d));
      c.on('close', () => { if (conn === c) { conn = null; handlers.onLeave(); } });
      c.on('error', () => {});
    });
    peer.on('disconnected', () => { if (!closed) { try { peer.reconnect(); } catch { /* nada */ } } });
    peer.on('error', (e) => {
      if (e.type === 'unavailable-id') { peer.destroy(); code = newCode(); open(); return; }
      handlers.onError(peerErrorText(e));
    });
  }
  open();

  return {
    get code() { return code; },
    send(msg) { if (conn && conn.open) conn.send(msg); },
    close() { closed = true; peer?.destroy(); },
  };
}

// Se une a una sala. handlers: onOpen(), onMessage(msg), onClose(), onError(text)
export function joinRoom(code, handlers) {
  const peer = new window.Peer();
  let conn = null;
  let closed = false;
  peer.on('open', () => {
    conn = peer.connect(CONFIG.PEER_PREFIX + code.trim().toUpperCase(), { reliable: true });
    conn.on('open', () => handlers.onOpen());
    conn.on('data', (d) => handlers.onMessage(d));
    conn.on('close', () => { if (!closed) handlers.onClose(); });
    conn.on('error', (e) => handlers.onError(peerErrorText(e)));
  });
  peer.on('error', (e) => handlers.onError(peerErrorText(e)));
  return {
    send(msg) { if (conn && conn.open) conn.send(msg); },
    close() { closed = true; peer.destroy(); },
  };
}
