import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import {
  Instrument_Serif,
  JetBrains_Mono,
  Manrope,
  Noto_Sans_Devanagari,
} from "next/font/google";
import { SITE_NAME, SITE_URL } from "@/lib/book-seo";
import { APP_VERSION } from "@/lib/app-version";
import PwaManager from "@/components/PwaManager";
import { AiVoiceAssistant } from "@/components/three/AiVoiceAssistant";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-sans-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-serif-display",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono-label",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const viewport: Viewport = {
  themeColor: "#E2E8E1",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: `${SITE_NAME} — Editorial Book Library & Manga Sanctuary`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Explore curated Hindi and English books alongside right-to-left manga on BHIKMANGA with editorial summaries, 3D depth, Focus Zoom, and Talk-to-Speech.",
  keywords: [
    "BHIKMANGA",
    "read Hindi books online",
    "Hindi e-books library",
    "self development books in Hindi",
    "stock market books in Hindi",
    "manga reader online",
    "book summaries",
    "editorial digital library",
  ],
  authors: [{ name: "BHIKMANGA Editorial" }],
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
      { url: `/favicon.ico?v=${APP_VERSION}`, type: "image/x-icon" },
      { url: `/pwa-192.png?v=${APP_VERSION}`, sizes: "192x192", type: "image/png" },
      { url: `/pwa-512.png?v=${APP_VERSION}`, sizes: "512x512", type: "image/png" },
      { url: `/icon.png?v=${APP_VERSION}`, type: "image/png" },
    ],
    apple: [{ url: `/apple-touch-icon.png?v=${APP_VERSION}`, sizes: "180x180", type: "image/png" }],
    shortcut: `/favicon.ico?v=${APP_VERSION}`,
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: `${SITE_NAME} — Editorial Book Library & Manga Sanctuary`,
    description:
      "Read curated Hindi and English books and right-to-left manga online with summaries, Focus Zoom, ambient music, and Talk-to-Speech.",
    images: [
      {
        url: `/logo.jpg?v=${APP_VERSION}`,
        width: 1024,
        height: 1024,
        alt: "BHIKMANGA Crest Emblem",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Editorial Book & Manga Library`,
    description:
      "Read curated Hindi and English books and right-to-left manga online on BHIKMANGA.",
    images: [`/logo.jpg?v=${APP_VERSION}`],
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
      className={`${manrope.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} ${devanagari.variable} h-full antialiased scroll-smooth`}
    >
      <body className="min-h-full flex flex-col bg-[#E2E8E1] text-[#10201F] selection:bg-[#1F55A8]/20 selection:text-[#10201F]">
        {children}
        <Suspense fallback={null}>
          <AiVoiceAssistant />
        </Suspense>
        <PwaManager />
      </body>
    </html>
  );
}
