"use client";

import { useActionState } from "react";

import { login } from "@/app/actions/auth";
import type { ActionState } from "@/lib/errors";

const initialState: ActionState = { ok: true };

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="dos-label" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="dos-input"
          placeholder="demo@dos.app"
        />
      </div>
      <div>
        <label className="dos-label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="dos-input"
          placeholder="••••••••"
        />
      </div>

      {state && !state.ok && state.message ? (
        <p className="dos-error">{state.message}</p>
      ) : null}

      <button type="submit" disabled={pending} className="dos-btn dos-btn-primary w-full">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
