import "./globals.css";
import { Hanken_Grotesk } from "next/font/google";
const font = Hanken_Grotesk({ subsets: ["latin"] });
import { OpenPanelComponent } from '@openpanel/nextjs';
import Script from "next/script";
import { Metadata } from "next";
import Navbar from "@/components/navbar";
import { profileDescription, profileTitle } from "@/constants/profile";

export const metadata: Metadata = {
  metadataBase: new URL("https://ifti.engineer"),
  title: {
    default: profileTitle,
    template: "%s | Taha Iftikhar",
  },
  description: profileDescription,
  keywords: ["Full Stack AI Engineer", "Backend Development", "Document Processing", "TypeScript", "Python"],
  authors: [{ name: "Taha Iftikhar", url: "https://ifti.engineer/" }],
  creator: "Taha Iftikhar",
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.png', type: 'image/png' }
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-icon.png',
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://ifti.engineer",
    siteName: "Taha's Portfolio",
    title: profileTitle,
    description: profileDescription,
    images: [
      {
        url: "https://ifti.engineer/Website_overview.png",
        width: 1200,
        height: 630,
        alt: "Taha Iftikhar’s portfolio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@DexterIfti",
    creator: "@DexterIfti",
    title: profileTitle,
    description: profileDescription,
    images: [
      {
        url: "https://ifti.engineer/Website_overview.png",
        width: 1200,
        height: 630,
        alt: "Taha Iftikhar’s portfolio",
      },
    ],
  },
};

import { ThemeProvider } from "@/components/theme-provider";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${font.className} bg-[#fafafa] text-neutral-900 dark:bg-[#111010] dark:text-white antialiased`}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={true}>
          <OpenPanelComponent
            clientId="89e02301-b6bb-4341-a2b4-29d138532b7b"
            trackScreenViews={true}
          />
          <Navbar />
          {children}
          <Script src="/oneko.js" strategy="afterInteractive" />
        </ThemeProvider>
      </body>
    </html>
  );
}
