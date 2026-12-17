// Subscripció a un canal de Supabase Realtime amb WebSocket pur (protocol Phoenix 1.0.0).
// onReady es crida cada vegada que entrem al canal (també després de reconnectar).
export function subscribe({ url, key, topic, onEvent, onReady = () => {}, WebSocket, heartbeat = 20000, retry = 2000 }) {
  const address = `${url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${key}&vsn=1.0.0`;
  const channel = `realtime:${topic}`;
  let socket, beat, timer, ref = 0, closed = false;

  const send = (to, event, payload) => {
    socket.send(JSON.stringify({ topic: to, event, payload, ref: String(++ref) }));
  };

  function connect() {
    socket = new WebSocket(address);
    socket.onopen = () => {
      send(channel, 'phx_join', { config: { broadcast: { self: true }, private: false } });
      beat = setInterval(() => send('phoenix', 'heartbeat', {}), heartbeat);
    };
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.topic !== channel) return;
      if (message.event === 'phx_reply' && message.payload.status === 'ok') onReady();
      if (message.event === 'broadcast') onEvent(message.payload.event, message.payload.payload);
    };
    socket.onclose = () => {
      clearInterval(beat);
      if (!closed) timer = setTimeout(connect, retry);
    };
  }

  connect();
  return function unsubscribe() {
    closed = true;
    clearTimeout(timer);
    clearInterval(beat);
    socket.close();
  };
}
