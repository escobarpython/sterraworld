import type { Metadata, Viewport } from "next";
import { Space_Mono } from "next/font/google";
import "./globals.css";

// Propositalmente "tosco": mono, bordas pretas, nada de enfeite.
const mono = Space_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "Sterraworld · editor",
  description: "Salve o seu adesivo do Sterra no mapa.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#05030a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${mono.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
