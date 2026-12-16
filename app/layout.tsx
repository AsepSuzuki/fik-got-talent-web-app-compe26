import type { Metadata } from "next";
import { Gabarito, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const gabarito = Gabarito({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-gabarito",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "cyberlearn — belajar cyber security 5 menit sehari",
    template: "%s · cyberlearn",
  },
  description:
    "Satu soal CTF kecil setiap hari untuk pemula, dikerjakan di terminal Linux yang berjalan di browser.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${gabarito.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
