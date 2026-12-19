import Link from "next/link";
import { notFound } from "next/navigation";
import BackButton from "@/components/shared/back";
import JsonLd from "@/components/JsonLd";
import { Projects } from "@/constants";
import { formatArticleDate, getPublishedBlogPosts } from "@/constants/blogs";
import { profileName } from "@/constants/profile";
import hljs from "@/lib/highlight";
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
  const path = articlePath(post.slug);
  const url = absoluteUrl(path);
  const projects = Projects.filter(({ slug }) => post.projectSlugs?.includes(slug));
  const related = getPublishedBlogPosts()
    .filter((other) => other.slug !== post.slug && other.tags.some((tag) => post.tags.includes(tag)))
    .slice(0, 3);

  return (
    <main id="main-content" tabIndex={-1} className="container mx-auto min-h-screen px-5 pb-16 pt-6">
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
      <div className="mx-auto max-w-[640px]">
        <div className="w-fit"><BackButton href="/blog" label="All articles" /></div>
        <article className="blog-content mt-8">
          <header>
            <h1 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">{post.title}</h1>
            <p className="mt-4 text-lg text-gray-300">{post.excerpt}</p>
            <p className="mt-4 text-sm text-gray-400">
              By <Link href="/" className="underline">{profileName}</Link>
              {" · "}<time dateTime={post.publishedAt}>{formatArticleDate(post.publishedAt)}</time>
              {post.updatedAt && <> · Updated <time dateTime={post.updatedAt}>{formatArticleDate(post.updatedAt)}</time></>}
            </p>
          </header>
          {post.sections.length >= 3 && (
            <nav aria-label="Table of contents" className="mt-8 border-y border-white/10 py-4">
              <h2 className="font-semibold">On this page</h2>
              <ul className="mt-2 space-y-1 text-sm text-gray-300">
                {post.sections.map(({ id, heading }) => (
                  <li key={id}><a href={`#${id}`} className="underline underline-offset-4">{heading}</a></li>
                ))}
              </ul>
            </nav>
          )}
          {post.sections.map(({ id, heading, blocks }) => (
            <section key={id} className="mt-8">
              <h2 id={id} className="text-xl font-semibold">{heading}</h2>
              <div className="mt-3 space-y-4 text-gray-300 leading-7">
                {blocks.map((block, index) => {
                  if (block.kind === "paragraph") return <p key={index}>{block.text}</p>;
                  if (block.kind === "list") {
                    return <ul key={index} className="list-disc space-y-1 pl-5">
                      {block.items.map((item) => <li key={item}>{item}</li>)}
                    </ul>;
                  }
                  return (
                    <pre key={index} tabIndex={0} className="overflow-x-auto rounded-lg bg-[#111010] p-4 text-sm leading-6 text-neutral-100">
                      <code className="hljs" dangerouslySetInnerHTML={{
                        __html: hljs.highlight(block.code, { language: block.language, ignoreIllegals: true }).value,
                      }} />
                    </pre>
                  );
                })}
              </div>
            </section>
          ))}
          {!!post.references?.length && (
            <section className="mt-8">
              <h2 className="text-xl font-semibold">References</h2>
              <ul className="mt-3 space-y-2">
                {post.references.map(({ name, url }) => <li key={url}><a href={url} className="underline">{name}</a></li>)}
              </ul>
            </section>
          )}
        </article>
        {!!(projects.length || related.length) && (
          <aside className="mt-8 border-t border-white/10 pt-6">
            <h2 className="text-xl font-semibold">Related projects and articles</h2>
            <ul className="mt-3 space-y-2">
              {projects.map(({ name, slug }) => <li key={slug}><Link href={projectPath(slug)} className="underline">{name} case study</Link></li>)}
              {related.map(({ title, slug }) => <li key={slug}><Link href={articlePath(slug)} className="underline">{title}</Link></li>)}
            </ul>
          </aside>
        )}
      </div>
    </main>
  );
}
