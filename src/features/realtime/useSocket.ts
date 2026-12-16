import { useEffect, useRef, useSyncExternalStore } from "react";

import {
  getStatus,
  subscribeEvent,
  subscribeStatus,
  type SocketStatus,
} from "./socketManager";

/* Current state of the shared socket connection. */
export function useSocketStatus(): SocketStatus {
  return useSyncExternalStore(subscribeStatus, getStatus, getStatus);
}

/*
 * Listen to a named socket event for the life of the component.
 * The latest handler is always used without re-subscribing.
 */
export function useSocketEvent(
  event: string,
  handler: (payload: unknown) => void,
): void {
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    return subscribeEvent(event, (payload) => {
      handlerRef.current(payload);
    });
  }, [event]);
}
