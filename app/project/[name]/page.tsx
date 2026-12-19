import Image from "next/image";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import { getPublishedBlogPosts } from "@/constants/blogs";
import { profileName } from "@/constants/profile";
import { absoluteUrl, articlePath, breadcrumbs, pageMetadata, personId, projectPath, websiteId } from "@/lib/seo";
import BackButton from "@/components/shared/back";
import { ProjectCaseStudies } from "@/constants/case-studies";
import { Projects } from "@/constants";
import { notFound } from "next/navigation";
import {
  FiArrowUpRight,
  FiCheckCircle,
  FiExternalLink,
  FiGithub,
} from "react-icons/fi";

export const dynamicParams = false;

export async function generateStaticParams() {
  return Projects.map((p) => ({
    name: p.slug,
  }));
}

interface Props {
  params: {
    name: string;
  };
}

function getProject(slug: string) {
  return Projects.find(
    (p) => p.slug === slug
  );
}

function getUrlLabel(key: string) {
  if (key === "githubUrl") return "Source";
  if (key === "liveUrl") return "Live";
  if (key === "apiDocUrl") return "API docs";
  if (key === "apiUrl") return "API";

  return key.replace(/Url$/, "").replace(/([A-Z])/g, " $1").trim();
}

export function generateMetadata({ params }: Props) {
  const project = getProject(params.name);
  if (!project) notFound();

  const title = project.searchTitle ? `${project.name} — ${project.searchTitle}` : project.name;
  return pageMetadata({
    title,
    description: project.description,
    path: projectPath(project.slug),
    image: project.socialImage ? {
      url: project.socialImage,
      alt: `${title}, a project featured by ${profileName}`,
      width: 1200,
      height: 630,
    } : project.image,
  });
}

function SectionList({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  return (
    <section className="border-t border-white/10 py-7">
      <h2 className="text-xl font-semibold text-white">{title}</h2>
      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-sm leading-6 text-gray-300">
            <FiCheckCircle
              aria-hidden="true"
              className="mt-1 h-4 w-4 shrink-0 text-emerald-300"
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function ProjectPage(props: Props) {
  const project = getProject(props.params.name);

  if (!project) {
    notFound();
  }

  const caseStudy = ProjectCaseStudies[project.slug];
  const screenshots = caseStudy?.screenshots?.filter(({ src }) => src !== project.image?.url) ?? [];
  const path = projectPath(project.slug);
  const url = absoluteUrl(path);
  const relatedArticles = getPublishedBlogPosts().filter((post) => post.projectSlugs?.includes(project.slug));
  const projectLinks = Object.entries(project.urls).filter((entry) => entry[1]);
  const primaryProjectUrl =
    project.urls.githubUrl ??
    project.urls.liveUrl ??
    Object.values(project.urls).find(Boolean);

  return (
    <main id="main-content" tabIndex={-1} className="container mx-auto min-h-screen px-5 pb-16 pt-6">
      <JsonLd graph={[
        {
          "@type": "CreativeWork",
          "@id": `${url}#case-study`,
          url,
          name: project.name,
          description: project.description,
          isPartOf: { "@id": websiteId },
          author: { "@type": "Person", "@id": personId, name: profileName, url: absoluteUrl("/") },
          about: project.urls.githubUrl ? {
            "@type": "SoftwareSourceCode",
            name: project.name,
            codeRepository: project.urls.githubUrl,
          } : { "@type": "Thing", name: project.name },
        },
        breadcrumbs([{ name: "Home", path: "/" }, { name: "Projects", path: "/project" }, { name: project.name, path }]),
      ]} />
      <div className="mx-auto flex max-w-[760px] flex-col">
        <div className="w-fit">
          <BackButton href="/project" label="All projects" />
        </div>

        <article>
          <header className="mt-8 grid gap-6 lg:grid-cols-[1fr_15rem] lg:items-start">
            <div>
              <div className="flex flex-wrap gap-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1">
                  {project.status}
                </span>
              </div>
              <h1 className="mt-4 text-3xl font-bold leading-tight tracking-[-0.02em] text-white sm:text-4xl">
                {project.name}
              </h1>
              <p className="mt-4 max-w-[64ch] text-pretty text-base leading-7 text-gray-300">
                {project.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 lg:justify-end">
              {projectLinks.map(([key, url]) => (
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  key={key}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-neutral-700 px-3 py-2 text-sm font-semibold text-white outline-none transition-colors hover:bg-neutral-900 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111010]"
                >
                  {key === "githubUrl" ? (
                    <FiGithub aria-hidden="true" />
                  ) : (
                    <FiExternalLink aria-hidden="true" />
                  )}
                  {getUrlLabel(key)}
                </a>
              ))}
            </div>
          </header>

          {project.image ? (
            <figure className="mt-8">
              <div className="overflow-hidden rounded-lg border border-white/10 bg-neutral-900/40">
                <Image
                  className="mx-auto h-auto w-full object-cover"
                  src={project.image.url}
                  alt={project.image.alt}
                  priority
                  sizes="(max-width: 800px) calc(100vw - 40px), 760px"
                  width={project.image.width}
                  height={project.image.height}
                />
              </div>
              {project.image.source ? (
                <figcaption className="mt-2 text-center text-sm text-gray-400">
                  Source: {project.image.source}
                </figcaption>
              ) : null}
            </figure>
          ) : null}

          {caseStudy ? (
            <>
              <section className="mt-9 border-t border-white/10 py-7">
                <h2 className="text-xl font-semibold text-white">Problem</h2>
                <p className="mt-4 max-w-[68ch] text-pretty text-base leading-7 text-gray-300">
                  {caseStudy.problem}
                </p>
              </section>
              {caseStudy.contribution ? (
                <section className="border-t border-white/10 py-7">
                  <h2 className="text-xl font-semibold text-white">My Contribution</h2>
                  <p className="mt-4 max-w-[68ch] text-pretty text-base leading-7 text-gray-300">
                    {caseStudy.contribution}
                  </p>
                </section>
              ) : null}
              <SectionList title="Architecture" items={caseStudy.architecture} />
              <SectionList title="Key decisions" items={caseStudy.decisions} />
              <SectionList title="Tradeoffs" items={caseStudy.tradeoffs} />
              <SectionList title="What I learned" items={caseStudy.learned} />
            </>
          ) : null}

          {screenshots.length ? (
            <section className="border-t border-white/10 py-7">
              <h2 className="text-xl font-semibold text-white">Screenshots</h2>
              <div className="mt-4 grid gap-4">
                {screenshots.map((screenshot) => (
                  <figure
                    key={screenshot.src}
                    className="overflow-hidden rounded-lg border border-white/10 bg-neutral-900/40"
                  >
                    <Image
                      className="h-auto w-full object-cover"
                      src={screenshot.src}
                      alt={screenshot.alt}
                      width={screenshot.width}
                      height={screenshot.height}
                      sizes="(max-width: 800px) calc(100vw - 40px), 760px"
                      loading="lazy"
                    />
                  </figure>
                ))}
              </div>
            </section>
          ) : null}

          <section className={`border-t border-white/10 py-7 ${caseStudy ? "" : "mt-9"}`}>
            <h2 className="text-xl font-semibold text-white">Technology Stack</h2>
            <div className="mt-4 flex flex-row flex-wrap items-center justify-start gap-2">
              {project.tags?.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-sm font-medium text-gray-200"
                >
                  {tag}
                </span>
              ))}
            </div>
          </section>

          {primaryProjectUrl ? (
            <section className="border-t border-white/10 py-7">
              <a
                href={primaryProjectUrl}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-center gap-2 text-sm font-semibold text-gray-300 outline-none transition-colors hover:text-white focus-visible:text-white"
              >
                {project.urls.githubUrl ? `View ${project.name} source` : `Open ${project.name}`}
                <FiArrowUpRight
                  aria-hidden="true"
                  className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </a>
            </section>
          ) : null}
        </article>
        {relatedArticles.length > 0 && (
          <aside className="border-t border-white/10 py-7">
            <h2 className="text-xl font-semibold">Related engineering articles</h2>
            <ul className="mt-3 space-y-2">
              {relatedArticles.map(({ slug, title }) => (
                <li key={slug}><Link href={articlePath(slug)} className="underline underline-offset-4">{title}</Link></li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </main>
  );
}

export default ProjectPage;
