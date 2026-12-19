import type { MetadataRoute } from "next";
import { Projects } from "@/constants";
import { getPublishedBlogPosts } from "@/constants/blogs";
import { absoluteUrl, articlePath, indexablePages, projectPath } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const articles = getPublishedBlogPosts();

  return [
    ...indexablePages.map((path) => ({ url: absoluteUrl(path) })),
    ...Projects.map(({ slug }) => ({ url: absoluteUrl(projectPath(slug)) })),
    ...(articles.length ? [{ url: absoluteUrl("/blog") }] : []),
    ...articles.map((post) => ({
      url: absoluteUrl(articlePath(post.slug)),
      lastModified: post.updatedAt ?? post.publishedAt,
    })),
  ];
}
