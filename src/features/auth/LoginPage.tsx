import { useState } from "react";

import {
  Navigate,
  useLocation,
  useNavigate,
} from "react-router";

import LoginForm from "./components/LoginForm";
import { useAuth } from "../../contexts/useAuth";

import type { LoginCredentials } from "./types";

interface LoginLocationState {
  from?: {
    pathname?: string;
  };
}

const LOGIN_BACKGROUND_URL = `${import.meta.env.BASE_URL}assets/login-background.webp`;
const KLOUDSPOT_LOGO_URL = `${import.meta.env.BASE_URL}assets/kloudspot-logo.webp`;

export default function LoginPage() {
  const {
    login,
    isAuthenticated,
    sessionMessage,
  } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Redirect to the originally requested protected page.
  const locationState =
    location.state as LoginLocationState | null;

  const redirectPath =
    locationState?.from?.pathname ?? "/";

  // Redirect authenticated users away from Login.
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  // Preserve the existing backend authentication flow.
  const handleLogin = async (
    credentials: LoginCredentials,
  ) => {
    setIsSubmitting(true);
    setError(null);

    try {
      await login(credentials);

      navigate(redirectPath, {
        replace: true,
      });
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "Unable to sign in. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main
      className="relative flex min-h-dvh w-full items-center justify-center overflow-x-hidden bg-[#282829] bg-cover bg-center bg-no-repeat px-6 py-10 sm:px-8 lg:px-0"
      style={{
        backgroundImage: `
          linear-gradient(
            0deg,
            rgba(0, 0, 0, 0.4),
            rgba(0, 0, 0, 0.4)
          ),
          url("${LOGIN_BACKGROUND_URL}")
        `,
        fontFamily: "'IBM Plex Sans', sans-serif",
      }}
    >
      {/* Main content wrapper: Figma width 1110px */}
      <div className="mx-auto flex w-full max-w-[1110px] flex-col items-center justify-between gap-[66px] lg:flex-row">
        {/* Hero text */}
        <section className="flex min-h-[80px] w-full max-w-[428px] shrink-0 items-center justify-center bg-[rgba(26,26,26,0.1)] text-center lg:justify-start lg:text-left">
          <h1 className="w-full max-w-[428px] text-[32px] font-semibold leading-[40px] tracking-[0.02em] text-white">
            Welcome to the Crowd Management System
          </h1>
        </section>

        {/* Login card: 360px × 326px */}
        <section className="flex min-h-[326px] w-full max-w-[360px] shrink-0 flex-col overflow-hidden rounded-[8px] bg-white">
          {/* Branded login header: 110px */}
          <div
            className="flex h-[110px] min-h-[110px] w-full items-center justify-center px-6"
            style={{
              backgroundImage: `
                linear-gradient(
                  168.64deg,
                  rgba(14, 110, 108, 0) 28.15%,
                  rgba(14, 110, 108, 0.55) 111.91%
                ),
                radial-gradient(
                  130.14% 50% at 50% 50%,
                  #0A5D5C 0%,
                  #282829 100%
                )
              `,
            }}
          >
            <img
              src={KLOUDSPOT_LOGO_URL}
              alt="Kloudspot"
              className="h-[40px] w-auto max-w-[150px] object-contain"
            />
          </div>

          {/* Authentication form */}
          <LoginForm
            onSubmit={handleLogin}
            isSubmitting={isSubmitting}
            error={error}
            notice={sessionMessage}
          />
        </section>
      </div>
    </main>
  );
}
