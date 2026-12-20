import { pageMetadata } from "@/lib/seo";
import BackButton from "@/components/shared/back";
import ResumePreview from "@/components/ResumePreview";
import { FiDownload, FiExternalLink } from "react-icons/fi";

export const metadata = pageMetadata({
  title: "Resume",
  description: "View or download Taha Iftikhar’s resume for experience in full-stack AI engineering, backend services, and document processing.",
  path: "/resume",
});

const resumePdf = "/TahaResume.pdf";

export default function Resume() {
  return (
    <main id="main-content" tabIndex={-1} className="container mx-auto py-10 px-4">
      <div className="max-w-[640px] mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BackButton fallbackUrl="/" />
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <a
              href={resumePdf}
              target="_blank"
              rel="noopener noreferrer"
              className="control-target inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-gray-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              <FiExternalLink className="h-3.5 w-3.5" />
              Open PDF
            </a>
            <a
              href={resumePdf}
              download="Taha_Resume.pdf"
              className="control-target inline-flex items-center gap-2 rounded-md bg-white px-3.5 py-2 text-xs font-medium text-neutral-950 transition-colors hover:bg-gray-200"
            >
              <FiDownload className="h-3.5 w-3.5" />
              Download PDF
            </a>
          </div>
        </div>
        <h1 className="my-6 text-3xl font-bold text-white tracking-[-0.02em]">Taha Iftikhar’s Resume</h1>
        <p className="mb-6 text-gray-300">Backend-focused Full Stack AI Engineer working on backend services, AI applications, and document processing.</p>
        <ResumePreview src={resumePdf} />
      </div>
    </main>
  );
}
