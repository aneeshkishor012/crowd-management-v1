
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { authenticateUser } from "../features/auth/services/authService";

import type {
  LoginCredentials,
} from "../features/auth/types";

interface AuthContextType {
  token: string | null;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  /*
   * Store the JWT in application memory.
   * Persistent storage will be considered after the backend
   * token expiration and refresh policy is confirmed.
   */
  const [token, setToken] = useState<string | null>(null);

  /*
   * Authenticate and update application state.
   */
  const login = useCallback(
    async (credentials: LoginCredentials) => {
      const response = await authenticateUser(credentials);

      setToken(response.token);
    },
    []
  );

  /*
   * Clear the local authentication state.
   */
  const logout = useCallback(() => {
    setToken(null);
  }, []);

  const contextValue = useMemo(
    () => ({
      token,
      isAuthenticated: Boolean(token),
      login,
      logout,
    }),
    [token, login, logout]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

/*
 * Shared authentication hook.
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider."
    );
  }

  return context;
}
