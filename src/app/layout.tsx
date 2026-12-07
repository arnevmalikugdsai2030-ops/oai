import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hotel Aurelia Grand — The Always-On Concierge",
  description:
    "Warm Desert Photographic editorial hospitality intelligence for Hotel Aurelia Grand. Hybrid RAG retrieval, deterministic relevance gating, and multi-turn evaluation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@0,62..125,400;0,62..125,800;1,62..125,300&family=IBM+Plex+Mono:wght@400&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#0B2030] text-[#F5EDE2] antialiased selection:bg-[#C64A32] selection:text-[#F5EDE2]">
        {children}
      </body>
    </html>
  );
}
