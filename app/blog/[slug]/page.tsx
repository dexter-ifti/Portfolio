import Link from "next/link";
import { notFound } from "next/navigation";
import { FiArrowLeft, FiArrowUpRight, FiChevronDown } from "react-icons/fi";
import ArticleBody, { getArticleHeadings } from "@/components/article-body";
import JsonLd from "@/components/JsonLd";
import { Projects } from "@/constants";
import { formatArticleDate, getPublishedBlogPosts, readArticle } from "@/constants/blogs";
import { profileName } from "@/constants/profile";
import { absoluteUrl, articlePath, breadcrumbs, pageMetadata, personId, projectPath, websiteId } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return getPublishedBlogPosts().map(({ slug }) => ({ slug }));
}

function getArticle(slug: string) {
  const article = getPublishedBlogPosts().find((post) => post.slug === slug);
  if (!article) notFound();
  return article;
}

export function generateMetadata({ params }: { params: { slug: string } }) {
  const post = getArticle(params.slug);
  return pageMetadata({
    title: post.title,
    description: post.excerpt,
    path: articlePath(post.slug),
    image: post.image,
    article: { publishedTime: post.publishedAt, modifiedTime: post.updatedAt },
  });
}

export default function ArticlePage({ params }: { params: { slug: string } }) {
  const post = getArticle(params.slug);
  const markdown = readArticle(post.slug);
  const headings = getArticleHeadings(markdown);
  const outline = (
    <ul>
      {headings.map(({ id, title }) => <li key={id}><a href={`#${id}`}>{title}</a></li>)}
    </ul>
  );
  const path = articlePath(post.slug);
  const url = absoluteUrl(path);
  const projects = Projects.filter(({ slug }) => post.projectSlugs?.includes(slug));
  const related = getPublishedBlogPosts()
    .filter((other) => other.slug !== post.slug && other.tags.some((tag) => post.tags.includes(tag)))
    .slice(0, 3);

  return (
    <main id="main-content" tabIndex={-1} className="blog-content mx-auto min-h-screen max-w-[1040px] px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
      <JsonLd graph={[
        {
          "@type": "BlogPosting",
          "@id": `${url}#article`,
          url,
          mainEntityOfPage: url,
          isPartOf: { "@id": websiteId },
          headline: post.title,
          description: post.excerpt,
          author: { "@type": "Person", "@id": personId, name: profileName, url: absoluteUrl("/") },
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
          image: post.image ? absoluteUrl(post.image.url) : undefined,
        },
        breadcrumbs([{ name: "Home", path: "/" }, { name: "Engineering Blog", path: "/blog" }, { name: post.title, path }]),
      ]} />
      <div className="article-layout">
        <article className="min-w-0">
          <header className="article-header">
            <Link href="/blog" className="blog-back"><FiArrowLeft aria-hidden="true" /> All articles</Link>
            <h1 className="blog-display">{post.title}</h1>
            <p className="blog-dek">{post.excerpt}</p>
            <div className="blog-meta article-meta">
              <Link href="/">{profileName}</Link>
              <span aria-hidden="true">·</span>
              <time dateTime={post.publishedAt}>{formatArticleDate(post.publishedAt)}</time>
              <span aria-hidden="true">·</span>
              <span>{post.readTime}</span>
              {post.updatedAt && <> · Updated <time dateTime={post.updatedAt}>{formatArticleDate(post.updatedAt)}</time></>}
            </div>
          </header>
          {headings.length > 0 && (
            <details className="outline-mobile">
              <summary>On this page <FiChevronDown aria-hidden="true" /></summary>
              <nav className="article-outline" aria-label="On this page">{outline}</nav>
            </details>
          )}
          <ArticleBody markdown={markdown} headings={headings} />
          {!!(projects.length || related.length) && (
            <aside className="article-related" aria-label="Related writing and projects">
              <h2>Keep reading</h2>
              <ul>
                {related.map(({ title, href }) => (
                  <li key={href}><Link href={href}>{title}<FiArrowUpRight aria-hidden="true" /></Link></li>
                ))}
                {projects.map(({ name, slug }) => (
                  <li key={slug}><Link href={projectPath(slug)}>{name} case study<FiArrowUpRight aria-hidden="true" /></Link></li>
                ))}
              </ul>
            </aside>
          )}
        </article>
        {headings.length > 0 && (
          <nav className="article-outline outline-desktop" aria-label="On this page">
            <h2>On this page</h2>
            {outline}
          </nav>
        )}
      </div>
    </main>
  );
}
