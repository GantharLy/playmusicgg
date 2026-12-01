// Salas 1v1 a través de servidores MQTT públicos, por WebSocket seguro.
// Cada móvil solo se conecta "hacia fuera" a internet, así que funciona igual con
// datos móviles que con cualquier wifi. Sin cuentas ni claves.
//
// El anfitrión prueba los servidores en orden y se queda con el primero que responde.
// La primera letra del código indica qué servidor es, así el invitado va al mismo.
//
// Temas:  <RAIZ>/<CÓDIGO>/g  invitado -> anfitrión
//         <RAIZ>/<CÓDIGO>/h  anfitrión -> invitado

const BROKERS = [
  { url: 'wss://public.cloud.shiftr.io:443', username: 'public', password: 'public' },
  { url: 'wss://broker.emqx.io:8084/mqtt' },
  { url: 'wss://broker.hivemq.com:8884/mqtt' },
];
const PROBE_MS = 7000;
const ROOT = 'musijuego-gg/v1/';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const PING_MS = 4000;
const GONE_MS = 15000;
const JOIN_TIMEOUT_MS = 10000;

const rand = () => Math.random().toString(36).slice(2, 10);

const brokerOf = (code) => ALPHABET.indexOf(code[0]) % BROKERS.length;

export function newCode(brokerIndex = 0) {
  let s = '';
  do {
    s = '';
    for (let i = 0; i < 4; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  } while (brokerOf(s) !== brokerIndex);
  return s;
}

function connect(broker, { will, probe = false } = {}) {
  if (!window.mqtt) throw new Error('No se ha podido cargar la conexión. Revisa que tengas internet y recarga.');
  const { url, ...auth } = broker;
  return window.mqtt.connect(url, {
    ...auth,
    clientId: `mj_${rand()}`,
    clean: true,
    keepalive: 20,
    connectTimeout: probe ? PROBE_MS : 10000,
    reconnectPeriod: probe ? 0 : 2000,
    ...(will ? { will } : {}),
  });
}

// Intenta conectar con un servidor; resuelve con el cliente o null si no responde.
function probe(broker, will) {
  return new Promise((resolve) => {
    let c;
    try { c = connect(broker, { will, probe: true }); } catch { resolve(null); return; }
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (ok) { c.options.reconnectPeriod = 2000; resolve(c); } else { c.end(true); resolve(null); }
    };
    const timer = setTimeout(() => finish(false), PROBE_MS + 500);
    c.once('connect', () => finish(true));
    c.once('error', () => finish(false));
    c.once('close', () => finish(false));
  });
}

// Evita procesar dos veces un mensaje repetido (QoS 1 puede duplicar).
function deduper() {
  const seen = new Set();
  const order = [];
  return (mid) => {
    if (!mid) return false;
    if (seen.has(mid)) return true;
    seen.add(mid);
    order.push(mid);
    if (order.length > 300) seen.delete(order.shift());
    return false;
  };
}

function parse(buf) {
  try { return JSON.parse(typeof buf === 'string' ? buf : new TextDecoder().decode(buf)); } catch { return null; }
}

// Crea una sala. handlers: onReady(code), onJoin(), onMessage(msg), onLeave(), onError(text)
export function hostRoom(handlers) {
  let code = '';
  let tIn = '';
  let tOut = '';
  let client = null;
  const dup = deduper();
  let guestId = null;
  let guestAlive = false;
  let lastSeen = 0;
  let ready = false;
  let closed = false;

  const publish = (msg) => client?.publish(tOut, JSON.stringify({ ...msg, mid: rand() }), { qos: 1 });

  function subscribe() {
    client.subscribe(tIn, { qos: 1 }, (err) => {
      if (err) { handlers.onError('No se ha podido crear la sala. Inténtalo de nuevo.'); return; }
      if (!ready) { ready = true; handlers.onReady(code); } else publish({ t: 'resync' });
    });
  }

  (async () => {
    if (!window.mqtt) { handlers.onError('No se ha podido cargar la conexión. Revisa que tengas internet y recarga.'); return; }
    for (let i = 0; i < BROKERS.length && !closed; i++) {
      const c = newCode(i);
      const out = `${ROOT}${c}/h`;
      const cl = await probe(BROKERS[i], { topic: out, payload: JSON.stringify({ t: 'host-gone' }), qos: 1 });
      if (!cl) continue;
      if (closed) { cl.end(true); return; }
      code = c; tIn = `${ROOT}${c}/g`; tOut = out; client = cl;
      client.on('connect', subscribe); // reconexiones
      client.on('error', () => {}); // los reintentos los gestiona mqtt.js
      client.on('offline', () => { if (!closed) handlers.onError('Sin conexión a internet. Reintentando…'); });
      client.on('message', onMessage);
      subscribe();
      return;
    }
    if (!closed) handlers.onError('No se puede conectar con ningún servidor de salas. Revisa tu conexión a internet.');
  })();

  function onMessage(_topic, buf) {
    const m = parse(buf);
    if (!m || !m.id || dup(m.mid)) return;
    if (m.id !== guestId) {
      if (m.t !== 'hello') return;
      if (guestId && guestAlive) { publish({ t: 'full', to: m.id }); return; }
      guestId = m.id; // nuevo invitado (o el mismo que vuelve desde otra sesión)
    }
    lastSeen = Date.now();
    if (m.t === 'bye') {
      if (guestAlive) { guestAlive = false; handlers.onLeave(); }
      return;
    }
    if (!guestAlive) { guestAlive = true; handlers.onJoin(); }
    if (m.t === 'ping') return;
    const { id, mid, ...rest } = m;
    handlers.onMessage(rest);
  }

  const watchdog = setInterval(() => {
    if (guestAlive && Date.now() - lastSeen > GONE_MS) { guestAlive = false; handlers.onLeave(); }
  }, 3000);

  return {
    get code() { return code; },
    send(msg) { if (guestId) publish({ ...msg, to: guestId }); },
    close() {
      closed = true;
      clearInterval(watchdog);
      try { publish({ t: 'host-gone' }); } catch { /* nada */ }
      setTimeout(() => client?.end(true), 300);
    },
  };
}

// Se une a una sala. handlers: onOpen(), onMessage(msg), onClose(), onError(text)
export function joinRoom(code, handlers) {
  code = code.trim().toUpperCase();
  const id = rand();
  const tIn = `${ROOT}${code}/h`;
  const tOut = `${ROOT}${code}/g`;
  let client;
  try {
    client = connect(BROKERS[brokerOf(code)], { will: { topic: tOut, payload: JSON.stringify({ t: 'bye', id }), qos: 1 } });
  } catch (e) { setTimeout(() => handlers.onError(e.message)); return { send() {}, close() {} }; }

  const dup = deduper();
  let hello = null;
  let joined = false;
  let closed = false;
  let helloTimer = null;
  let pingTimer = null;
  let joinTimeout = null;

  const publish = (msg) => client.publish(tOut, JSON.stringify({ ...msg, id, mid: rand() }), { qos: 1 });

  function startHello() {
    clearInterval(helloTimer);
    helloTimer = setInterval(() => { if (!joined && hello) publish(hello); }, 2000);
  }

  client.on('connect', () => {
    client.subscribe(tIn, { qos: 1 }, (err) => {
      if (err) { handlers.onError('No se ha podido conectar con la sala.'); return; }
      if (hello) { joined = false; publish(hello); startHello(); } // reconexión
      else handlers.onOpen();
      if (!joined) {
        clearTimeout(joinTimeout);
        joinTimeout = setTimeout(() => {
          if (!joined && !closed) handlers.onError('No encuentro ninguna sala con ese código. Revisa que el anfitrión la tenga abierta.');
        }, JOIN_TIMEOUT_MS);
      }
    });
  });
  client.on('error', () => handlers.onError('Problema de conexión con el servidor de salas. Reintentando…'));
  client.on('offline', () => { if (!closed && joined) handlers.onClose(); });

  client.on('message', (_topic, buf) => {
    const m = parse(buf);
    if (!m || dup(m.mid)) return;
    if (m.to && m.to !== id) return;
    if (m.t === 'host-gone') { joined = false; if (!closed) handlers.onClose(); return; }
    if (m.t === 'resync') { if (hello) publish(hello); return; }
    if (!joined && m.t !== 'full') {
      joined = true;
      clearInterval(helloTimer);
      clearTimeout(joinTimeout);
      clearInterval(pingTimer);
      pingTimer = setInterval(() => publish({ t: 'ping' }), PING_MS);
    }
    const { to, mid, ...rest } = m;
    handlers.onMessage(rest);
  });

  return {
    send(msg) {
      if (msg.t === 'hello') { hello = msg; publish(msg); startHello(); return; }
      publish(msg);
    },
    close() {
      closed = true;
      clearInterval(helloTimer);
      clearInterval(pingTimer);
      clearTimeout(joinTimeout);
      try { publish({ t: 'bye' }); } catch { /* nada */ }
      setTimeout(() => client.end(true), 300);
    },
  };
}
