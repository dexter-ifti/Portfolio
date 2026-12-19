import { NextResponse } from "next/server";
import { getPublishedBlogPosts } from "@/constants/blogs";
import { ProjectCaseStudies } from "@/constants/case-studies";
import { Projects } from "@/constants";
import { digitalBizTech, education, leetCodeMilestone, profileDescription, profileLocation, skillGroups } from "@/constants/profile";

const SITE_URL = "https://ifti.engineer";

function bullets(items: string[]) {
  return items.map((item) => `- ${item}`).join("\n");
}

export function GET() {
  const projects = Projects.map((project) => {
    const caseStudy = ProjectCaseStudies[project.slug];
    const links = [
      `- Portfolio: ${SITE_URL}/project/${project.slug}`,
      project.urls.githubUrl ? `- GitHub: ${project.urls.githubUrl}` : null,
      project.urls.liveUrl ? `- Live: ${project.urls.liveUrl}` : null,
      project.urls.apiDocUrl ? `- API docs: ${project.urls.apiDocUrl}` : null,
      project.urls.apiUrl ? `- API: ${project.urls.apiUrl}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    return [
      `### ${project.name}`,
      `- Slug: ${project.slug}`,
      `- Description: ${project.description}`,
      `- Status: ${project.status}`,
      `- Stack: ${project.tags.join(", ")}`,
      links,
      caseStudy
        ? [
            caseStudy.contribution ? `- Taha’s contribution: ${caseStudy.contribution}` : "",
            `- Problem: ${caseStudy.problem}`,
            "- Architecture:",
            bullets(caseStudy.architecture),
            "- Key decisions:",
            bullets(caseStudy.decisions),
            "- Tradeoffs:",
            bullets(caseStudy.tradeoffs),
            "- Lessons learned:",
            bullets(caseStudy.learned),
          ].filter(Boolean).join("\n")
        : null,
    ]
      .filter(Boolean)
      .join("\n");
  }).join("\n\n");

  const publishedPosts = getPublishedBlogPosts();
  const blogPosts = publishedPosts
    .map((post) => {
      const publishedAt = post.publishedAt ? ` | Published: ${post.publishedAt}` : "";
      const url = post.href ? ` | URL: ${post.href}` : "";
      return `- ${post.title} | ${post.readTime}${publishedAt}${url} | Tags: ${post.tags.join(", ")} | ${post.excerpt}`;
    })
    .join("\n");

  const blogSection =
    publishedPosts.length > 0
      ? `\n## Blog and technical writing\n\n${blogPosts}\n\nBlog index: ${SITE_URL}/blog\n`
      : "";

  const content = `# Taha Iftikhar

${profileDescription}

- Handle: dexter_ifti / DexterIfti
- Based in: ${profileLocation}
- Portfolio: ${SITE_URL}
- Resume: ${SITE_URL}/resume (PDF: ${SITE_URL}/TahaResume.pdf)

## Contact and profiles

- Email: tahaiftikhar8@gmail.com
- GitHub: https://github.com/dexter-ifti
- LinkedIn: https://www.linkedin.com/in/ifti-taha/
- X / Twitter: https://x.com/DexterIfti/
- LeetCode: https://leetcode.com/ifti_taha/
- Schedule a chat: ${SITE_URL}/#schedule

## Work experience

### ${digitalBizTech.company}

- Position: ${digitalBizTech.position}
- Location: ${digitalBizTech.location}
- Duration: ${digitalBizTech.duration}
- Website: ${digitalBizTech.link}

${digitalBizTech.description}

${bullets(digitalBizTech.responsibilities)}

## Education and problem-solving

- ${education.degree}, ${education.university} (${education.years}). CGPA ${education.cgpa}.
- ${leetCodeMilestone} Practices data structures and algorithms in Java.

## Technical Skills

${skillGroups.map(({ title, skills }) => `### ${title}\n\n${skills.join(", ")}`).join("\n\n")}

## Projects

${projects}
${blogSection}
## Portfolio routes

- Home: ${SITE_URL}/
- Projects: ${SITE_URL}/project
- Blog: ${SITE_URL}/blog
- Resume: ${SITE_URL}/resume
- Skills: ${SITE_URL}/skills
- This agent profile: ${SITE_URL}/llms.txt

`;

  return new NextResponse(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
