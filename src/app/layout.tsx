import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { LevelProvider } from "@/components/LevelContext";

export const metadata: Metadata = {
  title: "SentinelSim — Cybersecurity Awareness & Simulation Platform",
  description:
    "Multi-level phishing & social engineering simulator (Class 1–5 to Master's), voice narration & commands, training CMS, and analytics.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-100">
        <LevelProvider>
          <Suspense
            fallback={
              <div className="h-16 border-b border-slate-800 bg-slate-950" />
            }
          >
            <Navbar />
          </Suspense>
          <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </main>
        </LevelProvider>
      </body>
    </html>
  );
}
