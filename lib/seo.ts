import type { Metadata } from "next";
import { profileHandle, profileName } from "@/constants/profile";

export const siteOrigin = "https://ifti.engineer";
export const personId = `${siteOrigin}/#person`;
export const websiteId = `${siteOrigin}/#website`;
export const indexablePages = ["/", "/project", "/resume"] as const;

export function absoluteUrl(path: string) {
  return new URL(path, siteOrigin).href;
}

export function projectPath(slug: string) {
  return `/project/${slug}`;
}

export function articlePath(slug: string) {
  return `/blog/${slug}`;
}

export interface SocialImage {
  url: string;
  alt: string;
  width: number;
  height: number;
}

const defaultImage: SocialImage = {
  url: "/social/portfolio.jpg",
  alt: "Taha Iftikhar, Full Stack AI Engineer, at ifti.engineer",
  width: 1200,
  height: 630,
};

export function pageMetadata({
  title,
  description,
  path,
  image = defaultImage,
  index = true,
  article,
}: {
  title: string;
  description: string;
  path: string;
  image?: SocialImage;
  index?: boolean;
  article?: { publishedTime: string; modifiedTime?: string };
}): Metadata {
  const fullTitle = `${title} | ${profileName}`;
  const url = absoluteUrl(path);
  const shareImage = { ...image, url: absoluteUrl(image.url) };

  return {
    title: { absolute: path === "/" ? title : fullTitle },
    description,
    alternates: { canonical: url },
    robots: index ? undefined : { index: false, follow: true },
    openGraph: {
      ...(article ? { type: "article" as const, authors: [absoluteUrl("/")], ...article } : { type: "website" as const }),
      locale: "en_US",
      siteName: profileName,
      title: path === "/" ? title : fullTitle,
      description,
      url,
      images: [shareImage],
    },
    twitter: {
      card: "summary_large_image",
      creator: `@${profileHandle}`,
      title: path === "/" ? title : fullTitle,
      description,
      images: [shareImage],
    },
  };
}

export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(({ name, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: absoluteUrl(path),
    })),
  };
}
