import Link from "next/link";
import { FiArrowLeft, FiRss } from "react-icons/fi";
import { getPublishedBlogPosts } from "@/constants/blogs";
import { pageMetadata } from "@/lib/seo";
import Blog from "@/components/blog";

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
    <main id="main-content" tabIndex={-1} className="blog-index mx-auto min-h-screen max-w-[720px] px-5 pb-16 pt-8 sm:pt-12">
      <Link href="/" className="blog-back"><FiArrowLeft aria-hidden="true" /> Portfolio</Link>
      <header className="mb-9 mt-8 sm:mt-11">
        <h1 className="blog-display">Engineering Blog</h1>
        <p className="blog-dek">Notes on backend engineering, document pipelines, and building with AI.</p>
      </header>
      <Blog />
      <footer className="mt-6 flex flex-wrap items-center justify-between gap-4 text-sm">
        <Link href="/project" className="blog-back">Browse project case studies</Link>
        <a href="/blog/feed.xml" className="blog-back"><FiRss aria-hidden="true" /> RSS feed</a>
      </footer>
    </main>
  );
}
