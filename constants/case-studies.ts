import { Projects } from "@/constants";

interface CaseStudyScreenshot {
  src: string;
  alt: string;
  width: number;
  height: number;
}

interface CaseStudyDetails {
  contribution?: string;
  problem: string;
  architecture: string[];
  decisions: string[];
  tradeoffs: string[];
  learned: string[];
  screenshots?: CaseStudyScreenshot[];
}

export interface ProjectCaseStudy extends CaseStudyDetails {
  summary: string;
  role: string;
  status: string;
}

const caseStudyDetails: Partial<Record<string, CaseStudyDetails>> = {
  "ledgerflow-invoice-processing": {
    contribution:
      "I implemented the Cloudflare-based email ingestion path so teams could receive invoices through dedicated addresses.",
    problem:
      "Finance and accounts payable teams receive invoices in different formats and often have to enter the same details by hand. LedgerFlow extracts those details and gives reviewers a place to compare them with the original document.",
    architecture: [
      "Vendors send invoices to dedicated addresses. Cloudflare Email Routing sends those messages to a Worker, where PostalMime parses the message and attachments.",
      "PDFs and images enter the FastAPI document pipeline. Mistral OCR reads the document, and an OpenAI extraction step turns the text into structured invoice data.",
      "PostgreSQL stores extracted data and uses row-level security policies for tenant data. The application uses role-based access within organizations.",
      "The React interface lets finance teams review and manage invoices. Connected teams can also organize documents by project in Google Drive.",
      "The platform records field-level confidence scores for selected values, tracks AI token usage and cost, keeps tenant audit logs, and runs scheduled background jobs.",
    ],
    decisions: [
      "The initial email integration used Gmail OAuth. Sensitive-scope verification added friction, so we implemented dedicated ingestion addresses with Cloudflare Email Routing and Workers. This lets teams receive invoices without connecting a user’s Gmail inbox.",
      "Automated arithmetic checks flag invoice discrepancies for review. Reviewers can check the extracted fields alongside the original document before accepting them.",
      "The ingestion path checks for duplicate messages. The application also generates a fingerprint from vendor, invoice number, and total to help identify potential duplicate invoices.",
    ],
    tradeoffs: [
      "Dedicated addresses avoid inbox permissions. Teams still need to route incoming invoices to those addresses.",
      "Keeping a review step adds work for finance teams, but gives them a chance to catch missing or incorrectly extracted values.",
    ],
    learned: [
      "An integration’s permission and verification requirements can change which solution is practical for customers.",
      "The extracted values are more useful when reviewers can trace them back to the source document.",
    ],
    screenshots: [
      {
        src: "/Invoice-Processin-Platform/dashboard.png",
        alt: "LedgerFlow dashboard with invoice status overview",
        width: 1883,
        height: 974,
      },
      {
        src: "/Invoice-Processin-Platform/invoice-side-by-side-checker.png",
        alt: "LedgerFlow invoice verification workspace with original document and extracted fields",
        width: 1883,
        height: 974,
      },
      {
        src: "/Invoice-Processin-Platform/financial-analsys-dashboard.png",
        alt: "LedgerFlow financial analytics dashboard",
        width: 1883,
        height: 974,
      },
      {
        src: "/Invoice-Processin-Platform/project-wise-invoice-view.png",
        alt: "LedgerFlow project-wise invoice allocation view",
        width: 1883,
        height: 974,
      },
      {
        src: "/Invoice-Processin-Platform/llm-tokens-usage-page.png",
        alt: "LedgerFlow LLM token usage and cost telemetry page",
        width: 1883,
        height: 974,
      },
      {
        src: "/Invoice-Processin-Platform/integrations-page.png",
        alt: "LedgerFlow integrations page for connected services",
        width: 1883,
        height: 974,
      },
    ],
  },
  "healthlab-medical-ai-reviewer": {
    contribution:
      "My work included developing OCR and AI extraction workflows, integrating multiple model providers, and building report-specific question answering with retrieval.",
    problem:
      "Lab reports vary by provider and may arrive as scans. HealthLab helps patients understand their results and gives clinicians structured data they can review across reports.",
    architecture: [
      "After PDF upload, the Python service tries PyMuPDF and pdfplumber. Mistral OCR handles scanned pages or documents where local extraction is insufficient.",
      "AI extraction maps values from the report, then normalization aligns biomarker names and units. Structured results are stored in PostgreSQL for charts, report comparisons, and PDF reports.",
      "A retrieval-based chatbot uses report context from pgvector to answer questions about uploaded reports.",
      "The Express API uses BullMQ and Redis for report, extraction, and PDF jobs. The product includes separate clinician and patient views, organization-scoped report queries, and branded PDF generation.",
      "The extraction service includes Microsoft Presidio and a regex fallback to identify personal information for tokenization.",
    ],
    decisions: [
      "Start with local text extraction and use OCR when the extracted text is too weak to use.",
      "Normalize biomarker names and units before handing results to charts, reports, and retrieval.",
      "Show changes across reports and explain values in plain language so readers can discuss them with their healthcare team.",
    ],
    tradeoffs: [
      "OCR can recover text from a scan, but adds cost and processing time. Local parsers work well when the PDF already contains usable text.",
      "Different lab layouts can produce missing or misread values. Normalization helps with naming and units, while uncertain results still need review.",
    ],
    learned: [
      "Changes to extraction and normalization affect every feature that relies on the structured data.",
      "Scanned pages, missing fields, and inconsistent units need to be considered early when designing the pipeline.",
    ],
    screenshots: [
      {
        src: "/ai-medical-report/clinical_dashboard.png",
        alt: "HealthLab clinician dashboard with patients, reports, appointments, and tasks",
        width: 1876,
        height: 1006,
      },
      {
        src: "/ai-medical-report/patient_dashboard.png",
        alt: "HealthLab patient dashboard for uploaded lab reports",
        width: 1876,
        height: 1006,
      },
      {
        src: "/ai-medical-report/report-view-dashboard-1.png",
        alt: "HealthLab clinical report review dashboard with biomarker balance",
        width: 1880,
        height: 1006,
      },
      {
        src: "/ai-medical-report/ai-chatbot.png",
        alt: "HealthLab AI chat assistant grounded in lab report context",
        width: 584,
        height: 647,
      },
      {
        src: "/ai-medical-report/biomarker-analysis.png",
        alt: "HealthLab biomarker analysis panel",
        width: 627,
        height: 399,
      },
      {
        src: "/ai-medical-report/report-timeline.png",
        alt: "HealthLab report timeline visualization",
        width: 1245,
        height: 329,
      },
    ],
  },
  tinyqueue: {
    contribution: "I built the queue, worker pool, and HTTP endpoints for submitting jobs and checking their status.",
    problem:
      "I wanted to understand what happens after an application hands work to a background worker, especially when several jobs are running or a handler fails.",
    architecture: [
      "Redis holds pending job IDs and job state. Workers claim jobs in FIFO order by atomically moving an ID to the processing list.",
      "A configurable worker pool runs handlers concurrently. The Express API exposes job status and pending and processing counts.",
      "A failed handler can trigger another attempt after an exponential delay, up to the job’s configured attempt limit.",
    ],
    decisions: [
      "Use explicit pending, processing, completed, and failed states so progress can be inspected.",
      "Keep retry scheduling in a process-local timer to make the prototype easy to follow.",
    ],
    tradeoffs: [
      "Retry timers are lost if the process stops, and interrupted jobs can remain on the processing list.",
      "FIFO applies to job claims. Concurrent jobs can finish in a different order.",
    ],
    learned: [
      "Moving a job atomically prevents competing workers from claiming the same queue entry. Crash recovery and delivery guarantees require additional design.",
    ],
  },
  streaker: {
    contribution: "I built and deployed the habit tracker, including its interface, API, and database.",
    problem:
      "People building a daily habit need a quick way to log it and see their progress over time.",
    architecture: [
      "A React and TypeScript interface lets users check off habits and view streaks.",
      "A Hono API runs on Cloudflare Workers. Neon PostgreSQL stores habit and activity data through Prisma ORM and Prisma Accelerate.",
      "TanStack Query manages fetched state and refreshes the relevant queries after updates.",
    ],
    decisions: [
      "Use Prisma Accelerate for database access from the Worker runtime.",
      "Keep habit and activity data in the database so progress survives reloads and return visits.",
    ],
    tradeoffs: [
      "Deploying the API on Workers simplifies hosting, while database connectivity needs to fit the serverless runtime.",
      "Habit updates need to stay in sync across the check-in interface and progress views.",
    ],
    learned: [
      "Deploying a daily-use app made database connectivity and client state as important as the habit-tracking feature itself.",
    ],
  },
  "mini-cursor": {
    contribution: "I built the Python CLI and wired model responses to the local tools.",
    problem:
      "I wanted to see how a coding assistant moves from a developer’s request to generating code, editing files, and using the terminal.",
    architecture: [
      "The Python CLI accepts a prompt. LangGraph manages the sequence of model calls and tool results, and LangChain binds the tools to the model.",
      "Tools let the model read and write files, inspect directories, and run terminal commands in the local environment.",
    ],
    decisions: [
      "Use the terminal for the experiment and return tool results to the model so it can use them in later steps.",
    ],
    tradeoffs: [
      "Commands run with the permissions of the local process. That makes the prototype suitable for experiments in an environment I control.",
    ],
    learned: [
      "I learned how model outputs become tool calls and how execution results shape the agent’s next action.",
    ],
  },
  paypulse: {
    problem:
      "PayPulse is a demo for exploring wallet balances and transfers using simulated funds.",
    architecture: [
      "React provides the wallet interface. An Express API and MongoDB store balances and transfer history.",
    ],
    decisions: [
      "Group the debit, credit, and transfer records in a MongoDB transaction so the demo does not commit a partial transfer.",
    ],
    tradeoffs: [
      "Running the transactional path locally requires a MongoDB replica set.",
    ],
    learned: [
      "A transfer flow needs to account for insufficient funds and concurrent updates.",
    ],
  },
  "customizable-caching-api": {
    problem: "An API for apps that need to store a small set of values by key.",
    architecture: ["Express exposes the endpoints, with PostgreSQL for persistence and Redis for cached reads."],
    decisions: ["Check the number of stored keys before accepting a new entry."],
    tradeoffs: ["Keeping data in two stores means updates and deletions have to reach both."],
    learned: ["A cache API needs clear rules for duplicate keys and what happens when it fills up."],
  },
  pencraft: {
    problem: "A small publishing app for people who want to write and revisit short posts.",
    architecture: ["React provides the interface, and a Hono API stores posts in PostgreSQL using Prisma."],
    decisions: ["Associate posts with their authors and check ownership when a post is edited."],
    tradeoffs: ["The editor focuses on a title and body, with limited formatting."],
    learned: ["A simple editing flow still needs explicit ownership rules."],
  },
  "social-media-api": {
    problem: "A backend for experimenting with the everyday actions in a social feed.",
    architecture: ["Express routes serve profiles, posts, and friend lists backed by MongoDB."],
    decisions: ["Keep routes for users, posts, and sign-in in separate modules."],
    tradeoffs: ["A friendship is stored on both user records, so adding or removing it requires two writes."],
    learned: ["The data model determines how many records a basic social action needs to update."],
  },
  "task-manager-api": {
    problem: "Users need to find open or high-priority tasks without sorting a full list by hand.",
    architecture: ["Express exposes task routes and MongoDB stores tasks by user."],
    decisions: ["Support filters for status and priority, plus sorting and pagination."],
    tradeoffs: ["Flexible list options add query parameters for clients to manage."],
    learned: ["Task ownership needs to be part of the list query as well as updates and deletes."],
  },
  "url-shortener": {
    problem: "Long URLs are awkward to share, especially when they include many query parameters.",
    architecture: ["Express resolves short IDs to destination URLs stored in MongoDB."],
    decisions: ["Generate a short ID for each submitted URL and record a timestamp on redirects."],
    tradeoffs: ["Storing a timestamp for each visit makes the record grow with use."],
    learned: ["Resolving a link and recording a visit have different storage needs."],
  },
  "currency-converter": {
    problem: "A simple way to check what an amount is worth in another currency.",
    architecture: ["A React interface fetches rates for the selected base currency and calculates the converted amount."],
    decisions: ["Keep rate fetching in a React hook and conversion inputs in the interface."],
    tradeoffs: ["The displayed conversion depends on the rates returned by the external service."],
    learned: ["Separating rate fetching from the form makes the calculation easier to follow."],
  },
};

export const ProjectCaseStudies: Partial<Record<string, ProjectCaseStudy>> = {};

for (const { slug, description, status } of Projects) {
  const details = caseStudyDetails[slug];
  if (details) {
    ProjectCaseStudies[slug] = {
      ...details,
      summary: description,
      role: details.contribution ?? "Personal project development",
      status,
    };
  }
}
