import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import ToolNav from "@/components/ToolNav";
import "./globals.css";

// shadcn's globals.css reads --font-sans, so the font variable must use that name.
const dmSans = DM_Sans({ variable: "--font-sans", subsets: ["latin"], axes: ["opsz"] });

export const metadata: Metadata = {
  title: "ferrisswheel",
  description: "Twelve lifestyle design exercises: fear-setting, dreamlining, an 80/20 audit, today's one thing, a yes / no filter, an overwhelm reset, a mini-retirement planner, comfort challenges, a skill planner, a daily journal, a good things jar and a self-interview. Private: everything saves to your device only.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#fbf9f9" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${dmSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans font-medium">
        <ToolNav />
        <main className="flex-1 w-full max-w-[800px] mx-auto px-6 pt-8 pb-10 sm:pt-12">{children}</main>
        <footer className="w-full max-w-[800px] mx-auto px-6 pb-10 text-meta text-muted-foreground">
          Based on Tim Ferriss&apos;s work, starting with his{" "}
          <a className="text-primary underline decoration-sky underline-offset-[3px]" href="https://www.youtube.com/watch?v=5J6jAC6XxAI" target="_blank" rel="noreferrer">
            fear-setting talk (TED, 2017)
          </a>
          . Not affiliated. Your runs stay on this device.
        </footer>
      </body>
    </html>
  );
}
