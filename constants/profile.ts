export const profileName = "Taha Iftikhar";
export const profileHandle = "DexterIfti";
export const profileRole = "Full Stack AI Engineer";
export const profileTitle = `${profileName} | ${profileRole}`;
export const profileImage = "/profile-320.webp";
export const profiles = {
  github: "https://github.com/dexter-ifti",
  linkedin: "https://www.linkedin.com/in/ifti-taha/",
  x: `https://www.x.com/${profileHandle}/`,
  leetCode: "https://leetcode.com/ifti_taha/",
} as const;
export const profileDescription =
  "Taha Iftikhar is a backend-focused Full Stack AI Engineer building AI applications, document processing systems, and backend services.";
export const profileLocation = "Bangalore, India";

export const education = {
  degree: "B.Tech in Computer Science and Engineering",
  university: "Integral University, Lucknow",
  years: "2022–2026",
  cgpa: "9.6/10",
};

export const leetCodeMilestone = "Solved 700+ problems on LeetCode.";

export const digitalBizTech = {
  company: "Digital Biz Tech",
  position: "Full Stack AI Engineer",
  location: "Remote",
  duration: "May 2026 – Present",
  link: "https://digitalbiz.tech/",
  image: "https://www.digitalbiz.tech/img/dbt-logo-white.svg",
  description:
    "I turn client requirements into working applications, from designing the solution to building APIs and interfaces and deploying them. My work includes using AI to extract information from documents and helping test, troubleshoot, and maintain client applications.",
  responsibilities: [
    "Understand client needs and design full-stack applications around their workflows.",
    "Build REST APIs, backend services, background jobs, and user interfaces.",
    "Integrate language models, OCR, and retrieval into document processing and data extraction workflows.",
    "Work on authentication, database design, and access boundaries for applications used by multiple organizations.",
    "Test, troubleshoot, deploy, and maintain client applications.",
  ],
};

export const skillGroups = [
  {
    id: "languages",
    title: "Programming Languages",
    description: "Application development and problem-solving with data structures and algorithms in Java.",
    skills: ["TypeScript", "JavaScript", "Python", "Java"],
  },
  {
    id: "backend",
    title: "Backend Development",
    description: "I build APIs, manage access to applications, and run work in the background.",
    skills: ["Node.js", "Express.js", "FastAPI", "Hono", "REST APIs", "Authentication and authorization", "Background job processing", "Webhooks"],
  },
  {
    id: "data",
    title: "Databases & Storage",
    description: "Data modeling, caching, and vector search using relational and document databases.",
    skills: ["PostgreSQL", "MongoDB", "Redis", "Prisma ORM", "pgvector", "Supabase"],
  },
  {
    id: "ai",
    title: "AI Engineering",
    description: "Document processing, structured extraction, and retrieval in client work, plus experiments with coding agents.",
    skills: ["OpenAI SDK", "LangChain", "LangGraph", "Google Gemini", "Mistral OCR", "Retrieval-Augmented Generation (RAG)", "Embeddings and vector search", "Tool and function calling", "Structured data extraction", "Document processing"],
  },
  {
    id: "frontend",
    title: "Frontend Development",
    description: "Responsive interfaces for reviewing information and working with backend and AI features.",
    skills: ["React", "Next.js", "Tailwind CSS", "TypeScript", "TanStack Query"],
  },
  {
    id: "cloud",
    title: "Cloud, DevOps & Tooling",
    description: "Application deployment, container management, and cloud configuration.",
    skills: ["Docker", "Docker Compose", "Linux", "Git and GitHub", "AWS S3", "CI/CD", "Oracle Cloud Infrastructure", "Cloudflare Workers", "Cloudflare Email Routing", "Traefik", "DNS and TLS configuration"],
  },
] as const;
