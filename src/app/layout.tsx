import type { Metadata } from "next";
import { Cormorant_Garamond, Figtree } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const figtree = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-figtree",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hotel Aurelia Grand — The Always-On Concierge",
  description:
    "Ask Hotel Aurelia Grand's concierge anything about your stay. Answers come from the hotel's own guides, with their sources.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${figtree.variable}`}
    >
      <body className="min-h-screen bg-[#0E2A24] font-sans text-white antialiased selection:bg-[#C9A45C]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
