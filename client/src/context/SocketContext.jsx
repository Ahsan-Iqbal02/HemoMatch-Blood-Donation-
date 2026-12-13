import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { TOKEN_KEY } from '../api/client';

// Where the live-update server is. In development: this same site (Vite forwards /socket.io to
// the API). In production: the API's own address, i.e. VITE_API_URL without the "/api" part.
function socketUrl() {
  try {
    return import.meta.env.VITE_API_URL ? new URL(import.meta.env.VITE_API_URL).origin : undefined;
  } catch {
    return undefined;
  }
}

const SocketContext = createContext({ socket: null, connected: false });

/**
 * Opens ONE live connection (Socket.io) while a user is logged in, and closes it on logout.
 * The login token is sent so the server knows whose updates to send here.
 */
export function SocketProvider({ children }) {
  const { user } = useAuth();
  const userId = user?._id;
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!userId) return undefined;
    const s = io(socketUrl(), { auth: { token: localStorage.getItem(TOKEN_KEY) } });
    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    setSocket(s);
    return () => {
      s.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [userId]);

  return <SocketContext.Provider value={{ socket, connected }}>{children}</SocketContext.Provider>;
}

// { connected } — e.g. to show a "live" dot.
export function useLiveUpdates() {
  return useContext(SocketContext);
}

/**
 * Run `handler(payload)` whenever the server sends `event` to this user:
 *   useSocketEvent(EVENTS.RESPONSE, (payload) => …);
 * Stops listening automatically when the component goes away.
 */
export function useSocketEvent(event, handler) {
  const { socket } = useContext(SocketContext);
  const handlerRef = useRef(handler);

  // Always call the latest handler (it may use fresh state) without re-subscribing.
  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    if (!socket) return undefined;
    const listener = (payload) => handlerRef.current(payload);
    socket.on(event, listener);
    return () => socket.off(event, listener);
  }, [socket, event]);
}
