import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { auth } from "@/auth";
import { AppShell } from "@/components/ui/app-nav";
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
  // This lookup reads the database. If it fails, the shell still renders, so the page's
  // error screen has somewhere to appear.
  const viewer = session?.user ? await getViewer().catch(() => null) : null;

  return (
    <html lang="en" className={inter.variable}>
      <body>
        {session?.user ? (
          <AppShell firstName={viewer?.firstName ?? "Your"} initial={viewer?.initial ?? "?"}>
            {children}
          </AppShell>
        ) : (
          children
        )}
      </body>
    </html>
  );
}
