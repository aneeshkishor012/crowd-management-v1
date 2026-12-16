import { createContext } from "react";

import type { LoginCredentials } from "../features/auth/types";

export interface AuthContextType {
  token: string | null;
  isAuthenticated: boolean;
  /* Set when a session ended unexpectedly (expired or rejected token). */
  sessionMessage: string | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);
