import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { LanguageProvider } from "@/context/LanguageContext";
import PWAUpdateHandler from "@/components/PWAUpdateHandler";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://wpomalaza.com"),
  title: "WPomalaza | Professional Portfolio",
  description: "Modern and lightweight professional portfolio for high-end web development.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "WPomalaza",
  },
  icons: {
    icon: "/icon.png?v=5",
    apple: "/apple-icon.png?v=5",
  },
  openGraph: {
    title: "WPomalaza | Professional Portfolio",
    description: "Modern and lightweight professional portfolio for high-end web development.",
    url: "https://wpomalaza.com",
    siteName: "WPomalaza",
    images: [
      {
        url: "/icon.png",
        width: 1024,
        height: 1024,
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "WPomalaza | Professional Portfolio",
    description: "Modern and lightweight professional portfolio for high-end web development.",
    images: ["/icon.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#245dcb",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        <LanguageProvider>
          <PWAUpdateHandler />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}

