import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { LevelProvider } from "@/components/LevelContext";

export const metadata: Metadata = {
  title: "BreachLab — Cybersecurity Awareness & Simulation Platform",
  description:
    "Animated MITRE-mapped kill-chain lab, phishing simulator, multi-tier training (Class 1–5 to Master's), classroom campaigns and LAN mode.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-100">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-accent focus:px-3 focus:py-1.5 focus:text-xs focus:font-semibold focus:text-accent-ink"
        >
          Skip to content
        </a>
        <LevelProvider>
          <Suspense
            fallback={
              <div className="h-16 border-b border-slate-800 bg-slate-950" />
            }
          >
            <Navbar />
          </Suspense>
          <main id="main-content" className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </main>
        </LevelProvider>
      </body>
    </html>
  );
}
