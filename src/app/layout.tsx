import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist_Mono, Figtree } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { SmoothScroll } from "@/components/smooth-scroll";

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "IngestOS — AI-Assisted Data Import for Construction Teams",
  description:
    "Import messy Excel, CSV, and JSON files for subcontractors, projects, workers, and certifications with hybrid column mapping, validation, and transactional bulk upsert.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn(
        "min-h-full antialiased font-sans",
        figtree.variable,
        geistMono.variable
      )}
    >
      <body className="min-h-screen flex flex-col bg-background text-foreground">
        <Suspense fallback={null}>
          <SmoothScroll />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
