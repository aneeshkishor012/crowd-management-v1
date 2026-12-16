
import { useState, type FormEvent } from "react";

import { Eye, EyeOff } from "lucide-react";

import type { LoginCredentials } from "../types";

interface LoginFormProps {
  onSubmit: (credentials: LoginCredentials) => Promise<void>;
  isSubmitting: boolean;
  error: string | null;
  notice?: string | null;
}

export default function LoginForm({
  onSubmit,
  isSubmitting,
  error,
  notice = null,
}: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    await onSubmit({
      email: email.trim(),
      password,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex min-h-[216px] w-full flex-col bg-white px-6 pb-6 pt-6"
      style={{
        fontFamily: "'IBM Plex Sans', sans-serif",
      }}
    >

      {/* Login ID and Password fields */}
      <div className="flex w-full flex-col gap-[22px]">

        {/* Login ID */}
        <div className="relative h-[44px] w-full">

          <label
            htmlFor="login-email"
            className="absolute -top-[11px] left-2 z-10 flex h-6 items-center bg-white px-1 text-[12px] font-medium leading-6 tracking-[-0.44px] text-[rgba(13,13,13,0.64)]"
          >
            Log In *
          </label>

          <input
            id="login-email"
            name="email"
            type="text"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            placeholder="Enter email or login ID"
            autoComplete="username"
            required
            disabled={isSubmitting}
            className="h-[44px] w-full rounded-[2px] border border-[rgba(13,13,13,0.1)] bg-white px-3 py-[10px] text-[12px] font-medium leading-6 tracking-[-0.44px] text-[#030303] outline-none transition placeholder:text-[#777777] focus:border-[#009490] focus:ring-1 focus:ring-[#009490] disabled:cursor-not-allowed disabled:opacity-60"
          />

        </div>

        {/* Password */}
        <div className="relative h-[44px] w-full">

          <label
            htmlFor="login-password"
            className="absolute -top-[11px] left-2 z-10 flex h-6 items-center bg-white px-1 text-[12px] font-medium leading-6 tracking-[-0.44px] text-[rgba(13,13,13,0.64)]"
          >
            Password *
          </label>

          <input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            placeholder="Enter password"
            autoComplete="current-password"
            required
            disabled={isSubmitting}
            className="h-[44px] w-full rounded-[2px] border border-[rgba(13,13,13,0.1)] bg-white px-3 py-[10px] pr-12 text-[12px] font-medium leading-6 tracking-[-0.44px] text-[#030303] outline-none transition placeholder:text-[#777777] focus:border-[#009490] focus:ring-1 focus:ring-[#009490] disabled:cursor-not-allowed disabled:opacity-60"
          />

          {/* Password visibility toggle */}
          <button
            type="button"
            onClick={() =>
              setShowPassword((current) => !current)
            }
            aria-label={
              showPassword ? "Hide password" : "Show password"
            }
            aria-pressed={showPassword}
            disabled={isSubmitting}
            className="absolute inset-y-0 right-3 flex items-center justify-center text-[#161616] transition hover:text-[#009490] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {showPassword ? (
              <EyeOff size={20} strokeWidth={1.8} />
            ) : (
              <Eye size={20} strokeWidth={1.8} />
            )}
          </button>

        </div>

      </div>

      {/* Session notice and backend error */}
      <div className="mt-4 flex flex-col gap-3">

        {notice && !error && (
          <p
            role="status"
            className="rounded-[4px] bg-[#F2F5F5] px-3 py-2 text-xs text-[#555555]"
          >
            {notice}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-[4px] bg-[#FDECEC] px-3 py-2 text-xs text-[#D92D20]"
          >
            {error}
          </p>
        )}

        {/* Login button: 312px × 42px */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex h-[42px] w-full items-center justify-center rounded-[8px] bg-[#009490] px-5 text-[16px] font-normal leading-[16px] tracking-[0.44px] text-white transition-colors hover:bg-[#007F7B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009490] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Logging in..." : "Login"}
        </button>

      </div>

    </form>
  );
}
