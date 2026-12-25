import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "MachineIQ — Intelligence Behind Every Machine.",
    template: "%s | MachineIQ",
  },
  description:
    "Enterprise industrial intelligence SaaS platform for SME and MSME manufacturers. Monitor operations, calculate OEE, manage maintenance, track energy, and simulate production scenarios.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans bg-[var(--miq-bg)] text-[var(--miq-text)]">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
