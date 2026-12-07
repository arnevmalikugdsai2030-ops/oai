import React from "react";

interface FadeInUpProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

// Kept as a plain wrapper so existing call sites stay unchanged. Scroll-triggered
// fade-ups on every block were removed in the redesign; the one animated moment
// is the hero load.
export function FadeInUp({ children, className = "" }: FadeInUpProps) {
  return <div className={className}>{children}</div>;
}
