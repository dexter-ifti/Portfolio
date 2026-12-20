import { readFileSync } from "node:fs";
import { join } from "node:path";
import { articlePath, type SocialImage } from "@/lib/seo";

interface BlogPost {
  title: string;
  slug: string;
  excerpt: string;
  tags: string[];
  projectSlugs?: string[];
}

interface PublishedPost extends BlogPost {
  status: "published";
  publishedAt: string;
  updatedAt?: string;
  image?: SocialImage;
}

type BlogEntry = (BlogPost & { status: "draft" }) | PublishedPost;

const blogPosts: BlogEntry[] = [
  {
    title: "Why One PDF Parser Was Not Enough for Our Medical Report Pipeline",
    slug: "why-one-pdf-parser-was-not-enough",
    excerpt: "How PyMuPDF, pdfplumber, and OCR work together to recover measurements from native PDFs and scanned lab reports.",
    tags: ["Document processing", "OCR"],
    projectSlugs: ["healthlab-medical-ai-reviewer"],
    status: "published",
    publishedAt: "2026-12-20",
  },
  {
    title: "A PDF Parsed Successfully. How Did I Decide Whether to Trust the Result?",
    slug: "designing-a-quality-driven-extraction-system",
    excerpt: "How a medical report pipeline decides when to run OCR, resolves conflicting measurements, and scores the quality of the merged result.",
    tags: ["Document processing", "OCR"],
    projectSlugs: ["healthlab-medical-ai-reviewer"],
    status: "published",
    publishedAt: "2026-11-26",
  },
  {
    title: "How We Put a PHI Boundary in Front of LLMs in a Medical Report Pipeline",
    slug: "phi-boundary-for-llms",
    excerpt: "How typed placeholders let text models extract lab measurements with masked patient identifiers, and where OCR sits in that boundary.",
    tags: ["Document processing", "Data privacy"],
    projectSlugs: ["healthlab-medical-ai-reviewer"],
    status: "published",
    publishedAt: "2026-10-09",
  },
  {
    title: "Designing tinyqueue around Redis lists",
    slug: "tinyqueue-redis-lists",
    excerpt: "Notes on the tradeoffs behind a small Redis-backed queue: FIFO processing, retry windows, worker concurrency, and what I kept deliberately simple.",
    tags: ["Redis", "Queues", "TypeScript"],
    projectSlugs: ["tinyqueue"],
    status: "draft",
  },
  {
    title: "Practical RAG pipelines for small products",
    slug: "practical-rag-pipelines",
    excerpt: "How I think about document ingestion, chunking, retrieval quality, and agent boundaries when the goal is shipping useful AI workflows.",
    tags: ["RAG", "AI", "Backend"],
    projectSlugs: ["healthlab-medical-ai-reviewer"],
    status: "draft",
  },
  {
    title: "What I look for in backend-heavy web apps",
    slug: "backend-heavy-web-apps",
    excerpt: "A compact checklist for APIs, database shape, auth flows, observability, and interface decisions that make full-stack projects easier to maintain.",
    tags: ["Backend", "APIs", "Product"],
    status: "draft",
  },
];

export function readArticle(slug: string) {
  return readFileSync(join(process.cwd(), "content", "blog", `${slug}.md`), "utf8")
    .replace(/^# .+\r?\n+/, "")
    .trim();
}

export function getPublishedBlogPosts() {
  return blogPosts
    .filter((post): post is PublishedPost => post.status === "published")
    .sort((first, second) => second.publishedAt.localeCompare(first.publishedAt))
    .map((post) => {
      const words = readArticle(post.slug).replace(/^```[^\n]*\n[\s\S]*?^```[ \t]*$/gm, "").match(/\S+/g)?.length ?? 0;

      return {
        ...post,
        href: articlePath(post.slug),
        readTime: `${Math.max(1, Math.ceil(words / 200))} min read`,
      };
    });
}

export function formatArticleDate(date: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(date));
}
