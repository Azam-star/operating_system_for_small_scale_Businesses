import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "DOS — Digital Operation System",
    template: "%s · DOS",
  },
  description:
    "Digital Operation System for small businesses — inventory, billing, customers and reports in one place.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
