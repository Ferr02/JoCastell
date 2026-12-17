import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { subscribe } from '../src/realtime.js';

let sockets;
class FakeSocket {
  constructor(url) { this.url = url; this.sent = []; sockets.push(this); }
  send(text) { this.sent.push(JSON.parse(text)); }
  close() { this.onclose(); }
  receive(message) { this.onmessage({ data: JSON.stringify(message) }); }
}
const start = extra => subscribe({ url: 'https://x.test', key: 'k', topic: 'game:1', onEvent: vi.fn(), WebSocket: FakeSocket, ...extra });

beforeEach(() => { sockets = []; vi.useFakeTimers(); });
afterEach(() => vi.useRealTimers());

describe('realtime', () => {
  it('entra al canal i envia batecs', () => {
    start();
    const [socket] = sockets;
    expect(socket.url).toBe('wss://x.test/realtime/v1/websocket?apikey=k&vsn=1.0.0');
    socket.onopen();
    expect(socket.sent[0]).toMatchObject({ topic: 'realtime:game:1', event: 'phx_join' });
    vi.advanceTimersByTime(20000);
    expect(socket.sent[1]).toMatchObject({ topic: 'phoenix', event: 'heartbeat' });
  });
  it('repartix només els missatges del canal', () => {
    const onEvent = vi.fn(), onReady = vi.fn();
    start({ onEvent, onReady });
    const [socket] = sockets;
    socket.receive({ topic: 'phoenix', event: 'phx_reply', payload: { status: 'ok' } });
    socket.receive({ topic: 'realtime:game:1', event: 'phx_reply', payload: { status: 'error' } });
    expect(onReady).not.toHaveBeenCalled();
    socket.receive({ topic: 'realtime:game:1', event: 'phx_reply', payload: { status: 'ok' } });
    socket.receive({ topic: 'realtime:game:1', event: 'broadcast', payload: { event: 'move', payload: { seq: 1 } } });
    socket.receive({ topic: 'realtime:game:1', event: 'system', payload: {} });
    expect(onReady).toHaveBeenCalledOnce();
    expect(onEvent).toHaveBeenCalledExactlyOnceWith('move', { seq: 1 });
  });
  it('funciona sense onReady', () => {
    start();
    expect(() => sockets[0].receive({ topic: 'realtime:game:1', event: 'phx_reply', payload: { status: 'ok' } })).not.toThrow();
  });
  it('reconnecta si cau, però no si el tanquem', () => {
    const unsubscribe = start();
    sockets[0].close();
    vi.advanceTimersByTime(2000);
    expect(sockets).toHaveLength(2);
    unsubscribe();
    vi.advanceTimersByTime(5000);
    expect(sockets).toHaveLength(2);
  });
});
