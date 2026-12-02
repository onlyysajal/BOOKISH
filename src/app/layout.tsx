import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  Geist,
  Noto_Sans_Devanagari,
} from "next/font/google";
import { SITE_NAME, SITE_URL } from "@/lib/book-seo";
import PwaManager from "@/components/PwaManager";
import { AiVoiceAssistant } from "@/components/three/AiVoiceAssistant";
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

export const viewport: Viewport = {
  themeColor: "#050a14",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: `${SITE_NAME} — 3D Interactive Digital Library & Hindi/English Book Reader`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Explore 352 curated Hindi and English books on BOOKISH with summaries, key takeaways, 3D library visuals, right-to-left page turning, Focus Zoom, and Talk-to-Speech.",
  keywords: [
    "BOOKISH",
    "read Hindi books online",
    "Hindi e-books library",
    "self development books in Hindi",
    "stock market books in Hindi",
    "book summaries",
    "3D digital library",
    "online book reader",
  ],
  authors: [{ name: "BOOKISH Editorial" }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: SITE_NAME,
  },
  formatDetection: {
    telephone: false,
  },
  alternates: {
    canonical: SITE_URL,
  },
  icons: {
    icon: [
      { url: "/favicon.ico?v=3", type: "image/x-icon" },
      { url: "/pwa-192.png?v=3", sizes: "192x192", type: "image/png" },
      { url: "/pwa-512.png?v=3", sizes: "512x512", type: "image/png" },
      { url: "/icon.png?v=3", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png?v=3", sizes: "180x180", type: "image/png" }],
    shortcut: "/favicon.ico?v=3",
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: `${SITE_NAME} — 3D Interactive Digital Library & Book Reader`,
    description:
      "Read 352 curated Hindi and English books online with summaries, right-to-left page turns, Focus Zoom, ambient music, and Talk-to-Speech.",
    images: [
      {
        url: "/logo.jpg?v=3",
        width: 1024,
        height: 1024,
        alt: "BOOKISH Digital Library Emblem",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — 3D Digital Book Library`,
    description:
      "Read 352 curated Hindi and English books online with summaries, Focus Zoom, and Talk-to-Speech.",
    images: ["/logo.jpg?v=3"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${cormorant.variable} ${devanagari.variable} h-full antialiased scroll-smooth`}
    >
      <body className="min-h-full flex flex-col bg-[#050a14] text-slate-50 selection:bg-teal-400/30 selection:text-teal-100">
        {children}
        <Suspense fallback={null}>
          <AiVoiceAssistant />
        </Suspense>
        <PwaManager />
      </body>
    </html>
  );
}
