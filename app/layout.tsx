import "./globals.css";
import { Hanken_Grotesk } from "next/font/google";
import { OpenPanelComponent } from "@openpanel/nextjs";
import Script from "next/script";
import type { Metadata } from "next";
import Navbar from "@/components/navbar";
import { ThemeProvider } from "@/components/theme-provider";
import { profileName, profileTitle } from "@/constants/profile";
import { Projects } from "@/constants";
import { getPublishedBlogPosts } from "@/constants/blogs";
import { absoluteUrl, articlePath, indexablePages, projectPath, siteOrigin } from "@/lib/seo";

const font = Hanken_Grotesk({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: profileTitle,
  authors: [{ name: profileName, url: absoluteUrl("/") }],
  creator: profileName,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png" },
    ],
    apple: "/apple-icon.png",
  },
};

// The existing integration accepts a browser function as source text.
const trackedPaths = [
  ...indexablePages, "/blog",
  ...Projects.map(({ slug }) => projectPath(slug)),
  ...getPublishedBlogPosts().map(({ slug }) => articlePath(slug)),
];
const analyticsFilter = `(event) => {
  if (location.origin !== ${JSON.stringify(siteOrigin)} ||
      event.type !== "track" || event.payload.name !== "screen_view") return false;
  const properties = event.payload.properties;
  const path = location.pathname;
  if (!${JSON.stringify(trackedPaths)}.includes(path)) return false;
  properties.__path = location.origin + path;
  if (properties.__referrer) {
    try { properties.__referrer = new URL(properties.__referrer).origin; }
    catch { delete properties.__referrer; }
  }
  return true;
}`;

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
            filter={analyticsFilter}
          />
          <a href="#main-content" className="skip-link">Skip to content</a>
          <Navbar />
          {children}
          <Script src="/oneko.js" strategy="lazyOnload" />
        </ThemeProvider>
      </body>
    </html>
  );
}
