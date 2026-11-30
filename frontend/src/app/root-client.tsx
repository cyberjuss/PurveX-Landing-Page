"use client";

import { ThemeProvider } from "@/contexts/theme-context";
import { ToastProvider } from "@/components/ui/toast";
import { ErrorReporter } from "@/components/error-reporter";

export default function RootClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider>
      <ErrorReporter />
      <ToastProvider>{children}</ToastProvider>
    </ThemeProvider>
  );
}
