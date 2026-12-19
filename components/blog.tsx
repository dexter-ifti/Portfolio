import Link from "next/link";
import { AiOutlineRight } from "react-icons/ai";
import { formatArticleDate, getPublishedBlogPosts } from "@/constants/blogs";

export default function Blog({ limit, headingLevel = 2 }: { limit?: number; headingLevel?: 2 | 3 }) {
  const posts = getPublishedBlogPosts().slice(0, limit);
  const Heading = headingLevel === 2 ? "h2" : "h3";

  if (!posts.length) {
    return <p className="border-y border-white/10 py-6 text-sm text-gray-400">No published posts yet.</p>;
  }

  return (
    <div className="divide-y divide-white/10 border-y border-white/10">
      {posts.map((post) => (
        <article key={post.slug} className="group py-4">
          <Heading className="text-lg font-medium text-gray-300">
            <Link href={post.href} className="flex items-center justify-between gap-3 hover:underline">
              {post.title}
              <AiOutlineRight aria-hidden="true" className="shrink-0" />
            </Link>
          </Heading>
          <p className="mt-2 text-sm leading-6 text-gray-400">{post.excerpt}</p>
          <p className="mt-3 text-xs text-neutral-600 dark:text-neutral-400">
            <time dateTime={post.publishedAt}>{formatArticleDate(post.publishedAt)}</time> · {post.readTime}
          </p>
        </article>
      ))}
    </div>
  );
}
