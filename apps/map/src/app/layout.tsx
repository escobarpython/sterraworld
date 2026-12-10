import type { Metadata, Viewport } from "next";
import { Inter, Unbounded } from "next/font/google";
import "./globals.css";

// Uma fonte só, de qualidade e com bom português.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
// Só para o título: pesada, larga, com cara de adesivo de skate.
const unbounded = Unbounded({ variable: "--font-unbounded", subsets: ["latin"], weight: "900" });

export const metadata: Metadata = {
  title: "Sterraworld",
  description: "Adesivos do Sterra colados pelo mundo. Make tech fun again.",
};

export const viewport: Viewport = {
  themeColor: "#05030a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${unbounded.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
