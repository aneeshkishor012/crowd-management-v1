import { useEffect, type ReactNode } from "react";

import { useAuth } from "../../contexts/useAuth";

import { connectSocket, disconnectSocket } from "./socketManager";

/*
 * Opens the shared socket while a user is signed in and closes it on
 * logout, so alerts and live occupancy never open separate connections.
 */
export function RealtimeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { token } = useAuth();

  useEffect(() => {
    if (!token) {
      disconnectSocket();
      return;
    }

    connectSocket(token);

    return () => {
      disconnectSocket();
    };
  }, [token]);

  return <>{children}</>;
}
