interface Project {
  name: string;
  slug: string;
  searchTitle?: string;
  socialImage?: string;
  image?: {
    url: string;
    alt: string;
    width: number;
    height: number;
    source?: string;
  };
  urls: {
    githubUrl?: string;
    liveUrl?: string;
    [key: string]: string | undefined;
  };
  description: string;
  status: string;
  featured?: {
    description: string;
    category: string;
  };
  tags: string[];
}

const streakerUsage = "has reached 150+ users";

export const Projects: Project[] = [
  {
    name: "HealthLab",
    slug: "healthlab-medical-ai-reviewer",
    searchTitle: "AI Medical Report Processing",
    socialImage: "/social/healthlab.jpg",
    image: {
      url: "/ai-medical-report/report-view-dashboard-1.png",
      width: 1880,
      height: 1006,
      alt: "HealthLab clinical report review dashboard",
    },
    urls: {},
    description: "Lab reports are hard to read and compare. HealthLab turns PDFs into structured results, visualizations, and plain-language explanations.",
    status: "Active client product",
    featured: {
      description: "AI-powered medical report processing and analysis.",
      category: "Client product",
    },
    tags: ["React", "TypeScript", "Express.js", "BullMQ", "Redis", "PostgreSQL", "Prisma ORM", "Python", "FastAPI", "PyMuPDF", "pdfplumber", "Mistral OCR", "OpenAI", "LangChain", "pgvector", "Presidio", "Supabase", "Docker"],
  },
  {
    name: "LedgerFlow",
    slug: "ledgerflow-invoice-processing",
    searchTitle: "AI Invoice Processing",
    socialImage: "/social/ledgerflow.jpg",
    image: {
      url: "/Invoice-Processin-Platform/invoice-side-by-side-checker.png",
      width: 1883,
      height: 974,
      alt: "LedgerFlow side-by-side invoice verification interface",
    },
    urls: {},
    description: "LedgerFlow extracts invoice data with OCR and AI, ingests attachments by email, and helps finance teams verify fields against the original document.",
    status: "Active client product",
    featured: {
      description: "Automated invoice extraction, processing and verification.",
      category: "Client product",
    },
    tags: ["React", "TypeScript", "Python", "FastAPI", "PostgreSQL", "Mistral OCR", "OpenAI", "Cloudflare Email Routing", "Cloudflare Workers", "PostalMime", "Google Drive", "Supabase"],
  },
  {
    name: "TinyQueue",
    slug: "tinyqueue",
    searchTitle: "Redis-Backed Job Queue",
    socialImage: "/social/tinyqueue.jpg",
    urls: {
      githubUrl: "https://github.com/dexter-ifti/tinyqueue"
    },
    description: "A lightweight Redis-backed job queue I built to explore background workers, job state, and retries.",
    status: "Experimental project",
    featured: {
      description: "Lightweight Redis-backed queue for background jobs.",
      category: "Experimental project",
    },
    tags: ["TypeScript", "Express.js", "Redis", "Bun"],
  },
  {
    name: "Streaker",
    slug: "streaker",
    searchTitle: "Habit Tracking Application",
    socialImage: "/social/streaker.jpg",
    image: {
      url: "/streaker.png",
      width: 1883,
      height: 974,
      alt: "Streaker - Habit Tracking Web App"
    },
    urls: {
      liveUrl: "https://streaker.in",
      githubUrl: "https://github.com/dexter-ifti/streaker"
    },
    description: `A habit tracker for checking off daily habits and seeing your streaks. Streaker ${streakerUsage}.`,
    status: "Deployed personal project",
    featured: {
      description: `A habit tracking application that ${streakerUsage}.`,
      category: "Personal product",
    },
    tags: ["React", "TypeScript", "Hono", "Cloudflare Workers", "PostgreSQL", "Neon", "Prisma ORM", "Prisma Accelerate", "Tailwind CSS", "TanStack Query"],
  },
  {
    name: "Mini-Cursor",
    slug: "mini-cursor",
    searchTitle: "Terminal AI Coding Assistant",
    image: {
      url: "/mini-cursor.png",
      width: 1920,
      height: 968,
      alt: "Mini-Cursor - AI Coding Assistant"
    },
    urls: {
      githubUrl: "https://github.com/dexter-ifti/mini-cursor"
    },
    description: "An experimental terminal coding assistant that explores how AI can generate code and use local development tools.",
    status: "Prototype",
    featured: {
      description: "An experimental terminal-based AI coding assistant.",
      category: "Prototype",
    },
    tags: ["Python", "LangChain", "LangGraph"],
  },
  {
    name: "PayPulse",
    slug: "paypulse",
    searchTitle: "Simulated Digital Wallet",
    image: {
      url: "/paypulse.png",
      width: 1883,
      height: 974,
      alt: "PayPulse - Payment App"
    },
    urls: {
      liveUrl: "https://pay-pulse-roan.vercel.app/",
      githubUrl: "https://github.com/dexter-ifti/PayPulse"
    },
    description: "A simulated wallet for trying balance checks, transfers between demo accounts, and transaction history.",
    status: "Demo",
    tags: ["React", "Express.js", "MongoDB", "Mongoose", "Tailwind CSS", "Zod"],
  },
  {
    name: "Customizable Caching API",
    slug: "customizable-caching-api",
    image: {
      url: "/cache-api.png",
      width: 1920,
      height: 968,
      alt: "Customizable Caching API"
    },
    urls: {
      liveUrl: "https://my-cache-r4kn.onrender.com",
      apiDocUrl: "https://my-cache-r4kn.onrender.com/doc/",
      githubUrl: "https://github.com/dexter-ifti/my-cache"
    },
    description: "An API for storing, retrieving, and removing cached values with a limit on the number of entries.",
    status: "Personal project",
    tags: ["Node.js", "Express.js", "Redis", "PostgreSQL", "Prisma ORM", "Swagger UI"],
  },
  {
    name: "Pencraft",
    slug: "pencraft",
    searchTitle: "Full-Stack Blogging App",
    image: {
      url: "/pencraft.png",
      width: 1920,
      height: 968,
      alt: "Pencraft - Blog Website"
    },
    urls: {
      liveUrl: "https://pencraft-sage.vercel.app/",
      githubUrl: "https://github.com/dexter-ifti/Pencraft"
    },
    description: "A blogging app for writing, editing, publishing, and reading posts.",
    status: "Personal project",
    tags: ["React", "Hono", "Cloudflare Workers", "PostgreSQL", "Prisma ORM", "Tailwind CSS", "Zod"],
  },
  {
    name: "Social Media API",
    slug: "social-media-api",
    image: {
      url: "/social-media-api.png",
      width: 1920,
      height: 968,
      alt: "Social Media API"
    },
    urls: {
      githubUrl: "https://github.com/dexter-ifti/anonymous-media"
    },
    description: "A REST API for profiles, posts, likes, and friend lists.",
    status: "Personal project",
    tags: ["Express.js", "MongoDB", "JWT"],
  },
  {
    name: "Task Manager API",
    slug: "task-manager-api",
    urls: {
      githubUrl: "https://github.com/dexter-ifti/task-manager-backend",
      apiDocUrl: "https://github.com/dexter-ifti/task-manager-backend#task-manager-api-documentation"
    },
    description: "An API for creating and updating tasks, with filters and sorting for task lists.",
    status: "Personal project",
    tags: ["Node.js", "Express.js", "MongoDB", "JWT"],
  },
  {
    name: "URL Shortener",
    slug: "url-shortener",
    urls: {
      githubUrl: "https://github.com/dexter-ifti/url-shortner"
    },
    description: "A small service for creating short links that redirect to longer URLs.",
    status: "Personal project",
    tags: ["Node.js", "Express.js", "MongoDB"],
  },
  {
    name: "Currency Converter",
    slug: "currency-converter",
    image: {
      url: "/currency-convertor.png",
      width: 1920,
      height: 968,
      alt: "Currency Converter"
    },
    urls: {
      liveUrl: "https://main--gilded-cheesecake-66b01e.netlify.app/",
      githubUrl: "https://github.com/dexter-ifti/currency-converter"
    },
    description: "A small web app for converting an amount between currencies using fetched exchange rates.",
    status: "Personal project",
    tags: ["React", "Tailwind CSS"],
  },
];

export const FeaturedProjects = Projects.filter(
  (project): project is Project & Required<Pick<Project, "featured">> => Boolean(project.featured),
);
export const OtherProjects = Projects.filter((project) => !project.featured);
