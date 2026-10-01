import { redirect } from "next/navigation";

import Nav from "@/components/nav";
import SetupNotice from "@/components/setup-notice";
import { isSupabaseConfigured } from "@/lib/env";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured) {
    // Before setup, show the built-in checklist instead of crashing on
    // database calls.
    redirect("/login");
  }

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="px-4 pb-20 pt-6 md:ml-56 md:px-8 md:pb-10">
        <SetupNotice />
        {children}
      </main>
    </div>
  );
}
