import Link from "next/link";
import { FiArrowUpRight } from "react-icons/fi";
import { formatArticleDate, getPublishedBlogPosts } from "@/constants/blogs";

export default function Blog({ limit, headingLevel = 2 }: { limit?: number; headingLevel?: 2 | 3 }) {
  const posts = getPublishedBlogPosts().slice(0, limit);
  const Heading = headingLevel === 2 ? "h2" : "h3";

  if (!posts.length) {
    return <p className="border-y border-white/10 py-6 text-sm text-gray-400">No published posts yet.</p>;
  }

  return (
    <ul className="blog-list border-t border-white/10">
      {posts.map((post) => (
        <li key={post.slug} className="border-b border-white/10">
          <article>
            <Link href={post.href} className="blog-row group" aria-labelledby={`listing-${post.slug}`}>
              <div>
                <p className="blog-meta">
                  <time dateTime={post.publishedAt}>{formatArticleDate(post.publishedAt)}</time>
                  <span aria-hidden="true">·</span>
                  <span>{post.readTime}</span>
                </p>
                <Heading id={`listing-${post.slug}`} className="blog-row-title">{post.title}</Heading>
                <p className="blog-row-excerpt">{post.excerpt}</p>
              </div>
              <FiArrowUpRight className="blog-row-arrow" aria-hidden="true" />
            </Link>
          </article>
        </li>
      ))}
    </ul>
  );
}
