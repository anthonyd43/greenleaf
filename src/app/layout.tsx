import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { auth } from "@/auth";
import { AppShell } from "@/components/ui/app-nav";
import { getShellSummary } from "@/lib/queries";
import { getViewer } from "@/lib/viewer";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Greenleaf",
  description: "Household utility bill splitting",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();
  // These lookups read the database. If one fails, the shell still renders, so the page's
  // error screen has somewhere to appear.
  const [viewer, summary] = session?.user
    ? await Promise.all([getViewer().catch(() => null), getShellSummary().catch(() => null)])
    : [null, null];

  return (
    <html lang="en" className={inter.variable}>
      <body>
        {session?.user ? (
          <AppShell
            user={{
              name: viewer?.housemate?.name ?? viewer?.firstName ?? "Your account",
              email: viewer?.email ?? null,
              initial: viewer?.initial ?? "?",
            }}
            summary={summary}
          >
            {children}
          </AppShell>
        ) : (
          children
        )}
      </body>
    </html>
  );
}
