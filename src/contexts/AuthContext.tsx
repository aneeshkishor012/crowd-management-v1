
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { authenticateUser } from "../features/auth/services/authService";
import {
  getTokenExpiryMs,
  readStoredSession,
  writeStoredToken,
} from "../features/auth/tokenStorage";
import { setUnauthorizedHandler } from "../services/apiClient";

import { AuthContext } from "./auth-context";

import type { LoginCredentials } from "../features/auth/types";

interface AuthProviderProps {
  children: ReactNode;
}

const SESSION_EXPIRED_MESSAGE =
  "Your session has expired. Please sign in again.";

// setTimeout cannot exceed a signed 32-bit integer of milliseconds.
const MAX_TIMEOUT_MS = 2_147_483_647;

export function AuthProvider({ children }: AuthProviderProps) {
  const [storedSession] = useState(readStoredSession);
  /*
   * The JWT is restored from sessionStorage so a refresh keeps the
   * session. It is cleared on logout, on a 401, and when the tab closes.
   */
  const [token, setToken] = useState<string | null>(
    storedSession.token,
  );
  const [sessionMessage, setSessionMessage] = useState<string | null>(
    storedSession.expired ? SESSION_EXPIRED_MESSAGE : null,
  );

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      const response = await authenticateUser(credentials);

      writeStoredToken(response.token);
      setSessionMessage(null);
      setToken(response.token);
    },
    [],
  );

  const logout = useCallback(() => {
    writeStoredToken(null);
    setToken(null);
    setSessionMessage(null);
  }, []);

  /*
   * End the session because the backend or the token expiry said so.
   */
  const expireSession = useCallback(() => {
    writeStoredToken(null);
    setSessionMessage(SESSION_EXPIRED_MESSAGE);
    setToken(null);
  }, []);

  // Any 401 from a protected endpoint ends the session.
  useEffect(() => {
    setUnauthorizedHandler(expireSession);

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [expireSession]);

  // Log out automatically when the token reaches its expiry time.
  useEffect(() => {
    if (!token) return;

    const expiry = getTokenExpiryMs(token);

    if (expiry === null) return;

    let timer: number;

    const scheduleExpiry = () => {
      const remaining = expiry - Date.now();

      if (remaining <= 0) {
        timer = window.setTimeout(expireSession, 0);
        return;
      }

      timer = window.setTimeout(
        scheduleExpiry,
        Math.min(remaining, MAX_TIMEOUT_MS),
      );
    };

    scheduleExpiry();

    return () => {
      window.clearTimeout(timer);
    };
  }, [token, expireSession]);

  const contextValue = useMemo(
    () => ({
      token,
      isAuthenticated: Boolean(token),
      sessionMessage,
      login,
      logout,
    }),
    [token, sessionMessage, login, logout],
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}
