import LoginForm from "./login-form";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-slate-100 lg:grid lg:grid-cols-[0.92fr_1.08fr]">
      <section className="flex min-h-[250px] flex-col justify-between overflow-hidden bg-slate-900 px-6 py-7 text-white sm:px-10 lg:min-h-screen lg:px-14 lg:py-12">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-blue-600 text-sm font-bold text-white">
            D
          </span>
          <span className="text-base font-semibold tracking-wide">DOS</span>
        </div>

        <div className="mt-10 max-w-lg lg:mt-0">
          <p className="mb-3 text-xs font-semibold uppercase text-blue-300">
            Digital Operation System
          </p>
          <h1 className="max-w-md text-3xl font-semibold leading-tight text-white sm:text-4xl">
            A clearer view of your business.
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-6 text-slate-300">
            A steady place to begin each business day.
          </p>
        </div>

        <p className="hidden text-xs text-slate-400 lg:block">
          Your business workspace
        </p>
      </section>

      <section className="flex min-h-[500px] items-center justify-center px-5 py-10 sm:px-8 lg:min-h-screen">
        <div className="w-full max-w-md">
          {isSupabaseConfigured ? (
            <div className="dos-card p-6 sm:p-9">
              <div className="mb-7">
                <p className="text-sm font-semibold text-blue-700">Welcome back</p>
                <h2 className="mt-1 text-2xl font-bold text-slate-900">Sign in</h2>
                <p className="mt-2 text-sm text-slate-500">
                  Sign in to continue to your workspace.
                </p>
              </div>
              <LoginForm />
            </div>
          ) : (
            <div className="dos-card p-6 sm:p-8">
              <p className="mb-2 text-sm font-semibold text-blue-700">
                One-time setup
              </p>
              <h2 className="text-xl font-bold text-slate-900">
                Connect your workspace
              </h2>
              <p className="mb-5 mt-2 text-sm text-slate-500">
                Set up a free Supabase project to continue.
              </p>
              <ol className="list-decimal space-y-3 border-t border-slate-200 pt-5 pl-5 text-sm leading-5 text-slate-700 marker:font-semibold marker:text-blue-700">
                <li>
                  Create a project at{" "}
                  <a
                    className="font-medium text-blue-700 underline"
                    href="https://supabase.com"
                    target="_blank"
                    rel="noreferrer"
                  >
                    supabase.com
                  </a>{" "}
                  (free tier is fine).
                </li>
                <li>
                  In the SQL Editor, run the part of{" "}
                  <code className="rounded bg-slate-100 px-1">supabase/schema.sql</code>{" "}
                  above the SEED DATA marker.
                </li>
                <li>
                  Under Authentication → Users, add{" "}
                  <code className="rounded bg-slate-100 px-1">demo@dos.app</code> with
                  any password (auto-confirm).
                </li>
                <li>
                  Copy <code className="rounded bg-slate-100 px-1">.env.example</code> to{" "}
                  <code className="rounded bg-slate-100 px-1">.env.local</code>, add
                  your project URL and anon key, then restart the dev server.
                </li>
                <li>
                  Sign in, then run the SEED DATA part of the SQL file to load demo
                  inventory, customers and invoices.
                </li>
              </ol>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
