import Link from "next/link";
import { getPublishedBlogPosts } from "@/constants/blogs";
import { pageMetadata } from "@/lib/seo";
import { FiEdit3 } from "react-icons/fi";
import Blog from "@/components/blog";
import BackButton from "@/components/shared/back";

const hasPosts = getPublishedBlogPosts().length > 0;
const metadataForBlog = pageMetadata({
  title: "Engineering Blog",
  description: "Technical articles by Taha Iftikhar on backend engineering, document processing, and building AI applications.",
  path: "/blog",
  index: hasPosts,
});

export const metadata = {
  ...metadataForBlog,
  alternates: {
    ...metadataForBlog.alternates,
    types: { "application/rss+xml": "/blog/feed.xml" },
  },
};

export default function BlogPage() {
  return (
    <main id="main-content" tabIndex={-1} className="container mx-auto min-h-screen px-5 pb-16 pt-6">
      <div className="mx-auto flex max-w-[640px] flex-col">
        <div className="w-fit">
          <BackButton fallbackUrl="/" />
        </div>

        <section className="mt-8 pb-7">
          <div className="flex items-start gap-3">
            <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-gray-200">
              <FiEdit3 aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-3xl font-bold leading-tight tracking-[-0.02em] text-white sm:text-4xl">
                Engineering Blog
              </h1>
            </div>
          </div>
        </section>

        <Blog />
        <div className="mt-6 flex flex-wrap gap-5 text-sm text-gray-400">
          <Link href="/project" className="underline underline-offset-4">Browse project case studies</Link>
          <a href="/blog/feed.xml" className="underline underline-offset-4">RSS feed</a>
        </div>
      </div>
    </main>
  );
}
