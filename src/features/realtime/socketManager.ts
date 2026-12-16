import { io, type Socket } from "socket.io-client";

/*
 * One shared Socket.IO connection for the whole app.
 *
 * It lives outside React so that several features (alerts, live
 * occupancy) can listen on the same connection. Subscriptions are kept
 * in our own registry, so a component can subscribe before the socket
 * exists, and subscriptions survive reconnects.
 */

export type SocketStatus =
  | "not-configured"
  | "connecting"
  | "reconnecting"
  | "connected"
  | "disconnected"
  | "error";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL?.trim() || "";

type EventHandler = (payload: unknown) => void;

let socket: Socket | null = null;
let status: SocketStatus = "disconnected";

const statusListeners = new Set<() => void>();
const eventHandlers = new Map<string, Set<EventHandler>>();

function setStatus(next: SocketStatus): void {
  if (status === next) return;

  status = next;
  statusListeners.forEach((listener) => listener());
}

/* useSyncExternalStore API */
export function subscribeStatus(listener: () => void): () => void {
  statusListeners.add(listener);

  return () => {
    statusListeners.delete(listener);
  };
}

export function getStatus(): SocketStatus {
  return status;
}

/*
 * Subscribe to a named server event. Returns an unsubscribe function.
 */
export function subscribeEvent(
  event: string,
  handler: EventHandler,
): () => void {
  let handlers = eventHandlers.get(event);

  if (!handlers) {
    handlers = new Set();
    eventHandlers.set(event, handlers);
  }

  handlers.add(handler);

  return () => {
    handlers.delete(handler);
  };
}

export function disconnectSocket(): void {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }

  setStatus(SOCKET_URL ? "disconnected" : "not-configured");
}

export function connectSocket(token: string): void {
  disconnectSocket();

  if (!SOCKET_URL) {
    setStatus("not-configured");
    return;
  }

  setStatus("connecting");

  const next = io(SOCKET_URL, {
    // The JWT is sent through Socket.IO auth, never in the URL.
    auth: { token },
    transports: ["websocket"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 10000,
  });

  let hasConnected = false;

  next.on("connect", () => {
    hasConnected = true;
    setStatus("connected");
  });
  next.on("disconnect", (reason) => {
    setStatus(
      hasConnected && reason !== "io server disconnect"
        ? "reconnecting"
        : "disconnected",
    );
  });
  next.on("connect_error", () => {
    setStatus(hasConnected ? "reconnecting" : "error");
  });
  next.io.on("reconnect_attempt", () => {
    setStatus(hasConnected ? "reconnecting" : "connecting");
  });
  next.io.on("reconnect_error", () => setStatus("error"));

  // Route every server event to the handlers registered for its name.
  next.onAny((event: string, payload: unknown) => {
    if (import.meta.env.DEV) {
      // Helps confirm event names while developing. Dev builds only.
      console.debug("[socket] event:", event, payload);
    }

    eventHandlers.get(event)?.forEach((handler) => handler(payload));
  });

  socket = next;
}
