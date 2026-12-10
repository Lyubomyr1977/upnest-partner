import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./admin.css";

const inter = Inter({ subsets: ["latin", "latin-ext", "cyrillic"], display: "swap" });

export const metadata: Metadata = { title: "UPNEST admin", robots: { index: false, follow: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk" className={inter.className}>
      <body className="adm">{children}</body>
    </html>
  );
}
