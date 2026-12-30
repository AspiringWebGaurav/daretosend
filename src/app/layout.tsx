import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { LoadingProvider } from "@/context/LoadingContext";
import { NavigationLoader } from "@/components/layout/NavigationLoader";
import { GlobalErrorSetup } from "@/components/layout/GlobalErrorSetup";

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

import { getBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  metadataBase: new URL(getBaseUrl()),
  title: "DareToSend",
  description: "Moderation-first anonymous feedback platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={jetbrainsMono.variable} data-scroll-behavior="smooth">
      <body className="font-mono antialiased overflow-x-clip">
        <LoadingProvider>
          <GlobalErrorSetup />
          <NavigationLoader />
          {children}
        </LoadingProvider>
      </body>
    </html>
  );
}

