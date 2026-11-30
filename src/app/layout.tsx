import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  Geist,
  Noto_Sans_Devanagari,
} from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-serif-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://bookish.vercel.app"
  ),
  title: {
    default: "BOOKISH — 3D Interactive Serverless Book Library",
    template: "%s | BOOKISH",
  },
  description:
    "Explore an atmospheric 3D Three.js library of 350+ books. Open any book with a 3D hardcover animation and read smoothly by scrolling in protected Read Mode.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${cormorant.variable} ${devanagari.variable} h-full antialiased scroll-smooth`}
    >
      <body className="min-h-full flex flex-col bg-[#0b0806] text-amber-50 selection:bg-amber-500/30 selection:text-amber-100">
        {children}
      </body>
    </html>
  );
}
