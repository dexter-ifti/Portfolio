import { articlePath, type SocialImage } from "@/lib/seo";

export type CodeLanguage = "bash" | "javascript" | "json" | "python" | "sql" | "typescript" | "yaml";

type ArticleBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "code"; language: CodeLanguage; code: string }
  | { kind: "list"; items: string[] };

interface ArticleSection {
  id: string;
  heading: string;
  blocks: ArticleBlock[];
}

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
  sections: ArticleSection[];
  references?: { name: string; url: string }[];
}

type BlogEntry = (BlogPost & { status: "draft" }) | PublishedPost;

const blogPosts: BlogEntry[] = [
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

export function getPublishedBlogPosts() {
  return blogPosts
    .filter((post): post is PublishedPost => post.status === "published")
    .sort((first, second) => second.publishedAt.localeCompare(first.publishedAt))
    .map((post) => {
      const words = post.sections.flatMap(({ blocks }) => blocks).flatMap((block) => {
        if (block.kind === "list") return block.items;
        if (block.kind === "paragraph") return [block.text];
        return [];
      }).join(" ").trim().split(/\s+/).length;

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
