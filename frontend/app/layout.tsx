import type { Metadata } from "next";
import {
  Instrument_Sans,
  Red_Hat_Mono,
  Wix_Madefor_Display,
} from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeFavicon } from "@/components/theme-favicon";
import "./globals.css";
import "./rich-text.css";

const display = Wix_Madefor_Display({
  variable: "--font-wix-madefor",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const sans = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

const mono = Red_Hat_Mono({
  variable: "--font-red-hat-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Centroid",
  description: "One unified workspace for your personal tools.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${display.variable} ${sans.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <ThemeProvider>
          <ThemeFavicon />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
