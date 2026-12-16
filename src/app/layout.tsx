import type { Metadata, Viewport } from "next";
import "@fontsource/anton";
import "@fontsource-variable/inter";
import "./globals.css";
import { Suspense } from "react";
import { NavProgress } from "@/components/nav-progress";
import { siteUrl } from "@/lib/league";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Wise SFL — Street Football League", template: "%s · Wise SFL" },
  description:
    "Halifax's street football league. Live scores, fixtures, standings and stats for the Wise SFL annual tournament at the BMO Centre.",
  openGraph: { images: ["/brand/og.png"], siteName: "Wise SFL" },
};

export const viewport: Viewport = { themeColor: "#08080a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Home intro: cover the page before its first paint so the page never flashes before the intro (see Intro). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(location.pathname==="/"&&!sessionStorage.getItem("sfl-intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("sfl-cover")}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-dvh">
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
