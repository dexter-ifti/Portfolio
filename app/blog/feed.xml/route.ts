import { getPublishedBlogPosts } from "@/constants/blogs";
import { profileName } from "@/constants/profile";
import { absoluteUrl, articlePath } from "@/lib/seo";

const entities: Record<string, string> = {
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
};

function xml(value: string) {
  return value.replace(/[&<>"']/g, (character) => entities[character]);
}

export function GET() {
  const items = getPublishedBlogPosts().map((post) => {
    const url = xml(absoluteUrl(articlePath(post.slug)));
    return `<item>
      <title>${xml(post.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${xml(post.excerpt)}</description>
      <pubDate>${new Date(post.publishedAt).toUTCString()}</pubDate>
    </item>`;
  });

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${profileName}’s Engineering Blog</title>
    <link>${absoluteUrl("/blog")}</link>
    <description>Engineering articles about backend systems, AI applications, and document processing.</description>
    <language>en</language>
    <atom:link href="${absoluteUrl("/blog/feed.xml")}" rel="self" type="application/rss+xml"/>
    ${items.join("\n    ")}
  </channel>
</rss>`,
    { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } },
  );
}
