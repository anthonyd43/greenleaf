import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { auth } from "@/auth";
import { AppShell } from "@/components/ui/app-nav";
import { Backdrop } from "@/components/ui/backdrop";
import { getViewer } from "@/lib/viewer";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz"],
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
    <html lang="en" className={bricolage.variable}>
      <body>
        <Backdrop />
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
