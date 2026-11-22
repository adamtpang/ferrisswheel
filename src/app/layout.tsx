import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

// shadcn's globals.css reads --font-sans, so the font variable must use that name.
const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "fearset",
  description: "Define your fears instead of your goals. A private fear-setting tool that saves to your device only.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#fafafa" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-6 sm:py-10">{children}</main>
        <footer className="w-full max-w-3xl mx-auto px-4 pb-8 text-xs text-muted-foreground">
          Based on Tim Ferriss&apos;s{" "}
          <a className="underline underline-offset-2" href="https://www.youtube.com/watch?v=5J6jAC6XxAI" target="_blank" rel="noreferrer">
            fear-setting talk (TED, 2017)
          </a>
          . Not affiliated. Your runs stay on this device.
        </footer>
      </body>
    </html>
  );
}
