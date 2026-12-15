
import { useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";

import type { LoginCredentials } from "../types";

interface LoginFormProps {
  onSubmit: (credentials: LoginCredentials) => Promise<void>;
  isSubmitting: boolean;
  error: string | null;
}

export default function LoginForm({
  onSubmit,
  isSubmitting,
  error,
}: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    await onSubmit({
      email: email.trim(),
      password,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      {/* Login ID */}
      <div className="space-y-1.5">
        <label
          htmlFor="login-email"
          className="block text-xs font-medium text-app-text-muted"
        >
          Log In *
        </label>

        <input
          id="login-email"
          name="email"
          type="text"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Enter email or login ID"
          autoComplete="username"
          required
          disabled={isSubmitting}
          className="h-11 w-full rounded-sm border border-app-border
            bg-app-surface px-3 text-sm text-app-text
            outline-none transition
            focus:border-app-primary focus:ring-1 focus:ring-app-primary
            disabled:opacity-60"
        />
      </div>

      {/* Password */}
      <div className="space-y-1.5">
        <label
          htmlFor="login-password"
          className="block text-xs font-medium text-app-text-muted"
        >
          Password *
        </label>

        <div className="relative">
          <input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter password"
            autoComplete="current-password"
            required
            disabled={isSubmitting}
            className="h-11 w-full rounded-sm border border-app-border
              bg-app-surface px-3 pr-12 text-sm text-app-text
              outline-none transition
              focus:border-app-primary focus:ring-1 focus:ring-app-primary
              disabled:opacity-60"
          />

          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            disabled={isSubmitting}
            className="absolute inset-y-0 right-3 flex items-center
              text-app-text-muted hover:text-app-text"
          >
            {showPassword ? (
              <EyeOff size={19} />
            ) : (
              <Eye size={19} />
            )}
          </button>
        </div>
      </div>

      {/* Backend authentication error */}
      {error && (
        <p
          role="alert"
          className="rounded-md bg-app-danger/10 px-3 py-2
            text-sm text-app-danger"
        >
          {error}
        </p>
      )}

      {/* Login button */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="flex h-11 w-full items-center justify-center
          rounded-md bg-app-primary px-4 text-sm font-medium text-white
          transition hover:bg-app-primary-hover
          disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Logging in..." : "Login"}
      </button>

    </form>
  );
}
