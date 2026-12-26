import type { Metadata } from "next";
import localFont from "next/font/local";
import { MotionProvider } from "@/components/motion-provider";
import { site } from "@/content/site";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

// The exact cut the design uses. The one next/font/google serves sets small text about 5% wider.
const archivo = localFont({
  src: "../assets/fonts/archivo-latin.woff2",
  weight: "400 800",
  declarations: [{ prop: "font-stretch", value: "100% 125%" }],
  variable: "--font-archivo",
});

// The canonical URL and Open Graph are in page.tsx, so that the "not found" page
// doesn't claim to be the home page. Images and icons come from files in this folder.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: site.title,
  description: site.description,
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script below adds a class to <html> before React hydrates.
    <html lang="en" className={archivo.variable} suppressHydrationWarning>
      <head>
        {/* Runs while the HTML is parsed, before first paint, so the pinned
            layout is there from the start. Without JavaScript there is no
            `js` class and the page reads as plain stacked sections. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `document.documentElement.classList.add("js")`,
          }}
        />
      </head>
      <body>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
