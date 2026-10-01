"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/dashboard", label: "Dashboard", icon: "▦" },
  { href: "/inventory", label: "Inventory", icon: "▤" },
  { href: "/billing", label: "Billing", icon: "＋" },
  { href: "/invoices", label: "Invoices", icon: "≡" },
  { href: "/customers", label: "Customers", icon: "☺" },
  { href: "/reports", label: "Reports", icon: "◔" },
];

export default function Nav() {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col border-r border-slate-200 bg-white px-3 py-5 md:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <span className="grid size-9 place-items-center rounded-lg bg-blue-700 text-sm font-bold text-white">
            D
          </span>
          <div>
            <p className="text-base font-bold tracking-tight text-slate-900">DOS</p>
            <p className="text-[11px] text-slate-500">Business workspace</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1">
          {links.map((l) => {
            const active = pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span aria-hidden className="w-4 text-center text-xs opacity-70">
                  {l.icon}
                </span>
                {l.label}
              </Link>
            );
          })}
        </nav>
        <form action="/api/auth/logout" method="post">
          <button
            type="submit"
            className="dos-btn dos-btn-secondary w-full text-xs"
          >
            Sign out
          </button>
        </form>
      </aside>

      {/* Mobile bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white md:hidden">
        {links.map((l) => {
          const active = pathname.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                active ? "text-blue-700" : "text-slate-500"
              }`}
            >
              <span aria-hidden className="text-sm">
                {l.icon}
              </span>
              {l.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
