import type { Metadata } from "next";
import { Inter, Lora, Space_Grotesk } from "next/font/google";
import "./globals.css";

const lora = Lora({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-lora",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hotel Aurelia Grand — The Always-On Concierge",
  description:
    "Modern atmospheric hospitality AI concierge for Hotel Aurelia Grand. Grounded RAG retrieval, deterministic relevance gating, and live 30-query benchmark telemetry.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${lora.variable} ${inter.variable} ${spaceGrotesk.variable}`}
    >
      <body className="min-h-screen bg-[#0f172a] font-sans text-white antialiased selection:bg-[#6366f1]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
