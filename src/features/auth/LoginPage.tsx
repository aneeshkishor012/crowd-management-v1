
import { useState } from "react";

import {
  Navigate,
  useLocation,
  useNavigate,
} from "react-router";

import LoginForm from "./components/LoginForm";
import { useAuth } from "../../contexts/AuthContext";

import type { LoginCredentials } from "./types";

interface LoginLocationState {
  from?: {
    pathname?: string;
  };
}

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /*
   * Redirect to the requested protected page after login.
   * Otherwise, open the Overview dashboard.
   */
  const locationState =
    location.state as LoginLocationState | null;

  const redirectPath =
    locationState?.from?.pathname ?? "/";

  /*
   * Prevent authenticated users from remaining on Login.
   */
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  /*
   * Handle real backend authentication.
   */
  const handleLogin = async (
    credentials: LoginCredentials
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
          : "Unable to sign in. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main
      className="relative flex min-h-screen w-full items-center
        justify-center overflow-hidden bg-cover bg-center bg-no-repeat
        px-6 py-10"
      style={{
        backgroundImage: `
          linear-gradient(
            rgba(7, 14, 19, 0.52),
            rgba(7, 14, 19, 0.52)
          ),
          url("/assets/login-background.webp")
        `,
      }}
    >
      <div
        className="grid w-full grid-cols-1 items-center gap-10
          px-[clamp(0rem,11.5vw,10rem)]
          lg:grid-cols-[minmax(0,1fr)_360px]"
      >
        {/* Welcome heading */}
        <section className="flex items-center justify-center
          text-center lg:justify-start lg:text-left">

          <h1 className="max-w-[600px] text-3xl font-bold
            leading-tight tracking-wide text-white md:text-[32px]">

            Welcome to the

            <br className="hidden lg:block" />

            <span className="block">
              Crowd Management System
            </span>

          </h1>
        </section>

        {/* Login card */}
        <section
          className="w-full max-w-[360px] justify-self-center
            overflow-hidden rounded-xl bg-app-surface
            shadow-[0_20px_60px_rgba(0,0,0,0.25)]
            lg:justify-self-end"
        >
          {/* Original Kloudspot branding */}
          <div
            className="flex h-[108px] items-center justify-center
              bg-[#004D4A] px-6"
          >
            <img
              src="/assets/kloudspot-logo.webp"
              alt="Kloudspot"
              className="h-auto w-[150px] object-contain"
            />
          </div>

          {/* Authentication form */}
          <div className="p-6">
            <LoginForm
              onSubmit={handleLogin}
              isSubmitting={isSubmitting}
              error={error}
            />
          </div>
        </section>
      </div>
    </main>
  );
}
