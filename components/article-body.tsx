import Image from "next/image";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { FiArrowDown, FiArrowUpRight } from "react-icons/fi";
import hljs from "@/lib/highlight";

const diagrams = {
  "extraction-architecture": {
    title: "Extraction service architecture",
    width: 651,
    height: 338,
    description: "The TypeScript API calls FastAPI, which fetches PDF bytes from storage. It sends the original PDF to OCR only when routed there, sends masked candidate text to the text models, and returns the extraction response to the API.",
  },
  "ocr-routing": {
    title: "When the pipeline calls OCR",
    width: 672,
    height: 1446,
    description: "A failed probe or fewer than 50 extractable characters routes straight to OCR. Otherwise, both local parsers run. An escalation rule can trigger OCR after local processing. The pipeline merges all available results and fails only when no candidate remains.",
  },
  "record-merge": {
    title: "How candidate records merge",
    width: 578,
    height: 927,
    description: "Infer each record’s page and row, then group by canonical biomarker name and page. Keep single records with their sources. Rank groups with multiple records and check for conflicts. Combine the winners and compute the merged quality score.",
  },
  "extraction-quality-decisions": {
    title: "From extractor candidates to report quality",
    width: 488,
    height: 1096,
    description: "Run both native extractors and normalize each successful candidate before deciding whether to try OCR. Add a successful OCR candidate if available. If OCR fails and no local candidate remains, extraction fails. Otherwise infer page locations, resolve records, and score the merged report.",
  },
  "measurement-disagreement": {
    title: "How the resolver handles conflicting values",
    width: 713,
    height: 987,
    description: "Rank records for one biomarker and page by field presence, confidence, and extractor priority. Matching values boost the winner’s confidence. Differing values keep the winner and record the disagreement, with an internal review flag when the difference is significant.",
  },
};

function Diagram({ name }: { name: keyof typeof diagrams }) {
  const { title, description, width, height } = diagrams[name];
  const src = `/blog-diagrams/${name}.svg`;

  return (
    <figure className="diagram">
      <figcaption className="diagram-heading">
        <span>{title}</span>
        <a href={src} aria-label={`View full-size diagram: ${title}`} target="_blank" rel="noreferrer">
          View full size <FiArrowUpRight aria-hidden="true" />
        </a>
      </figcaption>
      <div className="diagram-scroll" tabIndex={0} role="region" aria-label={title}>
        <Image src={src} alt={description} width={width} height={height} unoptimized />
      </div>
      <p className="diagram-scroll-hint">Scroll sideways to see the full diagram</p>
    </figure>
  );
}

function Pipeline({ title, code }: { title: string; code: string }) {
  const steps = code.split("\n").map((line) => line.trim().replace(/^→\s*/, ""));

  return (
    <figure className="pipeline">
      <figcaption>{title}</figcaption>
      <ol>
        {steps.map((step, index) => (
          <li key={step}>
            {index > 0 && <FiArrowDown aria-hidden="true" />}
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

export function getArticleHeadings(markdown: string) {
  const ids = new Set<string>();
  const headings = [];
  let inFence = false;

  const lines = markdown.split("\n");

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (/^```/.test(line)) inFence = !inFence;
    if (inFence || !line.startsWith("## ")) continue;

    const heading = line.slice(3).trim();
    const explicitId = /\s+\{#([a-z0-9-]+)\}$/.exec(heading);
    const title = explicitId ? heading.slice(0, explicitId.index) : heading;
    const stem = explicitId?.[1] ?? title.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").replace(/\s+/g, "-");
    let id = stem;
    for (let suffix = 2; ids.has(id); suffix++) id = `${stem}-${suffix}`;
    ids.add(id);
    headings.push({ id, title, line: index + 1, explicitId: Boolean(explicitId) });
  }

  return headings;
}

export default function ArticleBody({
  markdown,
  headings,
}: {
  markdown: string;
  headings: ReturnType<typeof getArticleHeadings>;
}) {
  const headingsByLine = new Map(headings.map((heading) => [heading.line, heading]));

  return (
    <div className="article-prose">
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2({ node, children }) {
            const line = node?.position?.start.line;
            const heading = line ? headingsByLine.get(line) : undefined;
            return <h2 id={heading?.id}>{heading?.explicitId ? heading.title : children}</h2>;
          },
          pre({ node, children }) {
            const block = node?.children[0];
            if (block?.type !== "element" || block.tagName !== "code") return <pre>{children}</pre>;

            const text = block.children[0];
            const code = text?.type === "text" ? text.value.trimEnd() : "";
            const language = /language-(\w+)/.exec(String(block.properties.className))?.[1];
            const label = block.data?.meta;
            if (language === "mermaid" && typeof label === "string" && Object.prototype.hasOwnProperty.call(diagrams, label)) {
              return <Diagram name={label as keyof typeof diagrams} />;
            }
            if (language === "flow" && typeof label === "string") {
              return <Pipeline title={label} code={code} />;
            }

            return (
              <pre tabIndex={0}>
                {language && hljs.getLanguage(language) ? (
                  <code className={`hljs language-${language}`} dangerouslySetInnerHTML={{
                    __html: hljs.highlight(code, { language, ignoreIllegals: true }).value,
                  }} />
                ) : children}
              </pre>
            );
          },
          table({ children }) {
            return (
              <div className="article-table" tabIndex={0} role="region" aria-label="Scrollable comparison table">
                <table>{children}</table>
              </div>
            );
          },
        }}
      >
        {markdown}
      </Markdown>
    </div>
  );
}
