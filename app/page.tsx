import { AiOutlineRight, AiOutlineMail } from "react-icons/ai";
import { FiArrowUpRight, FiFileText, FiGithub, FiTwitter, FiLinkedin, FiCalendar } from "react-icons/fi";
import { FeaturedProjects } from "@/constants";
import {
  digitalBizTech, education, leetCodeMilestone, profileDescription, profileHandle, profileImage,
  profileLocation, profileName, profileRole, profiles, profileTitle,
} from "@/constants/profile";
import { absoluteUrl, pageMetadata, personId, projectPath, websiteId } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import Link from "next/link";
import WorkExperience from "@/components/workexp";
import GithubStats from "@/components/githubstats";
import CalEmbed from "@/components/CalEmbed";
import Blog from "@/components/blog";
import SkillsSection from "@/components/SkillsSection";

export const metadata = pageMetadata({ title: profileTitle, description: profileDescription, path: "/" });

const profileGraph = [
  {
    "@type": "WebSite",
    "@id": websiteId,
    url: absoluteUrl("/"),
    name: profileName,
    publisher: { "@id": personId },
  },
  {
    "@type": "ProfilePage",
    "@id": absoluteUrl("/#profile"),
    url: absoluteUrl("/"),
    name: profileTitle,
    description: profileDescription,
    isPartOf: { "@id": websiteId },
    mainEntity: { "@id": personId },
  },
  {
    "@type": "Person",
    "@id": personId,
    name: profileName,
    alternateName: profileHandle,
    jobTitle: profileRole,
    url: absoluteUrl("/"),
    image: absoluteUrl(profileImage),
    sameAs: Object.values(profiles),
    worksFor: { "@type": "Organization", name: digitalBizTech.company, url: digitalBizTech.link },
    alumniOf: { "@type": "EducationalOrganization", name: education.university },
  },
];

export default function Home() {
  return (
    <main id="main-content" tabIndex={-1} className="container mx-auto pt-2 sm:pt-6">
      <JsonLd graph={profileGraph} />
      <div className="mx-auto mt-2 flex max-w-[640px] flex-col p-5 sm:mt-8 lg:p-0">
        <div>
          <div className="flex flex-wrap items-baseline gap-x-2">
            <h1 className="text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
              {profileName}
            </h1>
            <span className="text-base text-neutral-600 dark:text-neutral-400 font-mono">/ {profileHandle}</span>
          </div>

          <p className="mt-4 text-xl font-medium text-gray-200 leading-snug">
            I build software and AI solutions that solve real problems.
          </p>

          <p className="mt-3 text-base text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-[60ch]">
            I&apos;m a backend-focused Full Stack AI Engineer who enjoys understanding problems, designing practical solutions, and building software that people can actually use.
          </p>
        </div>

        <div className="flex items-start mt-2 w-full justify-start flex-col">
          <div className="flex flex-col gap-4 w-full mt-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <a
                href="mailto:tahaiftikhar8@gmail.com"
                className="control-target inline-flex items-center gap-2 text-gray-300 transition-colors hover:text-neutral-900 dark:hover:text-white"
              >
                <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full motion-safe:animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
                </span>
                <span>Available for new opportunities</span>
              </a>
              <span className="text-neutral-600 dark:text-neutral-400">{profileLocation}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/resume"
                className="control-target inline-flex items-center justify-center gap-2 rounded-md bg-white px-4 py-2.5 text-sm font-semibold text-neutral-950 outline-none transition-colors hover:bg-gray-200 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111010]"
              >
                <FiFileText aria-hidden="true" />
                View resume
              </Link>
              <a
                href="#schedule"
                className="control-target inline-flex items-center justify-center gap-2 rounded-md border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-gray-200 outline-none transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111010]"
              >
                <FiCalendar aria-hidden="true" />
                Schedule chat
              </a>
              <a
                href="mailto:tahaiftikhar8@gmail.com"
                className="control-target inline-flex items-center justify-center gap-2 rounded-md border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-gray-200 outline-none transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111010]"
              >
                <AiOutlineMail aria-hidden="true" />
                Email me
              </a>

              <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 sm:ml-auto">
                <a
                  href={profiles.x}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X / Twitter profile"
                  className="control-target flex items-center justify-center rounded-md border border-white/10 bg-white/[0.04] p-2.5 text-gray-300 transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 outline-none"
                >
                  <FiTwitter className="text-lg" />
                </a>
                <a
                  href={profiles.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub profile"
                  className="control-target flex items-center justify-center rounded-md border border-white/10 bg-white/[0.04] p-2.5 text-gray-300 transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 outline-none"
                >
                  <FiGithub className="text-lg" />
                </a>
                <a
                  href={profiles.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn profile"
                  className="control-target flex items-center justify-center rounded-md border border-white/10 bg-white/[0.04] p-2.5 text-gray-300 transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 outline-none"
                >
                  <FiLinkedin className="text-lg" />
                </a>
                <a
                  href={profiles.leetCode}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LeetCode profile"
                  className="control-target flex items-center justify-center rounded-md border border-white/10 bg-white/[0.04] p-2.5 text-gray-300 transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 outline-none"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path
                      d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z"
                    />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>

        <WorkExperience />
        <section className="mt-8" aria-labelledby="featured-projects">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 id="featured-projects" className="text-2xl font-bold tracking-[-0.02em] text-white">
              Featured Projects
            </h2>
            <Link href="/project" className="control-target inline-flex items-center text-sm text-neutral-600 hover:underline dark:text-neutral-400">
              All projects
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-neutral-200 border-y border-neutral-200 dark:divide-white/10 dark:border-white/10">
            {FeaturedProjects.map((project) => (
              <li key={project.slug}>
                <Link
                  className="group flex items-center justify-between gap-3 py-3"
                  href={projectPath(project.slug)}
                  aria-labelledby={`featured-${project.slug}-name`}
                  aria-describedby={`featured-${project.slug}-category featured-${project.slug}-summary`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                      <h3
                        id={`featured-${project.slug}-name`}
                        className="text-lg font-medium leading-snug text-gray-200 group-hover:underline"
                      >
                        {project.name}
                      </h3>
                      <span id={`featured-${project.slug}-category`} className="text-xs text-neutral-600 dark:text-neutral-400">
                        {project.featured.category}
                      </span>
                    </div>
                    <p id={`featured-${project.slug}-summary`} className="mt-0.5 text-pretty text-base leading-snug text-gray-400">
                      {project.featured.description}
                    </p>
                  </div>
                  <AiOutlineRight aria-hidden="true" className="h-4 w-4 shrink-0 text-gray-400" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="mt-8" aria-labelledby="recent-writing">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="recent-writing" className="text-2xl font-bold tracking-[-0.02em] text-white">
              Recent Writing
            </h2>
            <Link href="/blog" className="blog-back">All articles</Link>
          </div>
          <Blog limit={2} headingLevel={3} />
        </section>
        <SkillsSection />

        <section className="mt-8 border-t border-white/10 pt-8" aria-labelledby="education">
          <h2 id="education" className="text-xl font-bold tracking-[-0.02em] text-white">
            Education &amp; Community
          </h2>
          <div className="mt-3 space-y-2 text-base leading-6 text-gray-300">
            <p>
              <strong>{education.degree}</strong>
              <br />
              {education.university} · {education.years} · CGPA {education.cgpa}
            </p>
            <p>
              {leetCodeMilestone} I use Java to practice data structures and algorithms.
            </p>
            <p>
              I helped lead the university Code Club and organize coding competitions and hackathons, including CodeCraft Championship and CodeSprint.
            </p>
          </div>
        </section>

        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl text-white mt-5 mb-4">GitHub activity</h2>
            <a
              href={profiles.github}
              target="_blank"
              rel="noopener noreferrer"
              className="control-target inline-flex items-center text-neutral-600 hover:underline dark:text-neutral-400"
            >
              GitHub profile
            </a>
          </div>
          <GithubStats username="dexter-ifti" />
        </section>

        <CalEmbed />

        <footer className="mt-10 border-t border-white/10 py-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl text-white">Contact</h2>
              <p className="mt-3 max-w-[56ch] text-pretty text-base leading-7 text-gray-300">
                Have a problem you want to solve with software or AI? I&apos;d be happy to discuss it.
              </p>
            </div>
            <a
              href="mailto:tahaiftikhar8@gmail.com"
              className="control-target inline-flex max-w-full items-center justify-center gap-2 rounded-md [overflow-wrap:anywhere] sm:shrink-0 bg-neutral-700 px-4 py-2.5 text-sm font-semibold text-white outline-none transition-colors hover:bg-neutral-900 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111010]"
            >
              <span className="min-w-0">tahaiftikhar8@gmail.com</span>
              <FiArrowUpRight aria-hidden="true" className="shrink-0" />
            </a>
          </div>
          <div className="mt-5 flex flex-wrap gap-3 text-sm">
            <a
              href={profiles.github}
              target="_blank"
              rel="noopener noreferrer"
              className="control-target inline-flex items-center gap-2 text-gray-400 transition-colors hover:text-white focus-visible:text-white"
            >
              GitHub
              <FiArrowUpRight aria-hidden="true" />
            </a>
            <a
              href={profiles.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="control-target inline-flex items-center gap-2 text-gray-400 transition-colors hover:text-white focus-visible:text-white"
            >
              LinkedIn
              <FiArrowUpRight aria-hidden="true" />
            </a>
            <a
              href={profiles.x}
              target="_blank"
              rel="noopener noreferrer"
              className="control-target inline-flex items-center gap-2 text-gray-400 transition-colors hover:text-white focus-visible:text-white"
            >
              X/Twitter
              <FiArrowUpRight aria-hidden="true" />
            </a>
          </div>
        </footer>

      </div>
    </main>
  );
}
