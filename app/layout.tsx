import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-inter"
});

export const metadata: Metadata = {
  title: "KSeF Invoice Translator MVP",
  description: "Proste narzędzie do tłumaczenia faktur KSeF XML/PDF i pobierania wyniku jako PDF."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl" className={inter.variable}>
      <body className="bg-surface text-text-strong">{children}</body>
    </html>
  );
}
