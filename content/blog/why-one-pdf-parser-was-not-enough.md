# Why One PDF Parser Was Not Enough for Our Medical Report Pipeline

A lab report can look perfectly readable in a PDF viewer and still be hard to parse. A person can follow a row from a test name to its result, unit, and reference range. The extraction code has to recover that relationship from the file. In a native PDF, those columns may flatten into an awkward text sequence. On a scanned page, the same row may exist only as pixels.

That distinction shaped the pipeline I built for Report SaaS. PyMuPDF reads the embedded text. pdfplumber gives the same document a second pass with explicit table extraction. Mistral OCR handles scans and acts as a third source when the native results give the pipeline a reason to escalate. On the text route, the pipeline can keep useful measurements from multiple candidates even when their text representations differ.

This walkthrough follows the implementation in `apps/extraction/app/extractors/`. The examples use synthetic data. The routing and merge rules come from the source code.

## Architecture at a glance

The TypeScript API sends the extraction service a file URL and upload ID through `POST /extract`. The FastAPI service downloads the PDF bytes. Local libraries run inside that service. The OCR call crosses an external boundary with the original PDF, while the later text-normalization and biomarker-parsing calls receive report text after the masking step.

```mermaid extraction-architecture
flowchart LR
    api["TypeScript API"] -->|"POST /extract"| extraction["FastAPI extraction service"]
    extraction -->|"Download PDF bytes"| storage["File storage"]
    extraction -.->|"Original PDF when routed"| ocr["Mistral OCR"]
    extraction -.->|"Masked candidate text"| models["Text normalization and biomarker models"]
    extraction -->|"Extraction response"| api
```

*Figure 1. The extraction service owns document routing and controls which representation it sends to each provider.*

The three extractors return the same basic shape. Each successful candidate carries full text, one-based page entries, a method name, page count, an extractor-specific confidence field, and metadata. That shared shape lets the orchestrator send the output of any extractor through the same masking, parsing, and scoring function.

| Extractor | What it reads | What it produces |
| --- | --- | --- |
| PyMuPDF | Embedded text in the PDF | Plain text per page |
| pdfplumber | Embedded text and detected tables | Page text with flattened table rows appended |
| Mistral OCR | The original PDF bytes | Markdown per page |

The extractors emit fixed confidence values of `0.95`, `0.88`, and `0.75`, respectively. Those fields belong to the extractor envelopes. The OCR decision for a single candidate uses a quality score computed after parsing, and the API response uses a score computed after merging.

## Step 1. Classify by extractable text

The pipeline opens the file with PyMuPDF and probes every page. It sums the length of each page’s stripped text and takes the text route at **50 characters or more**.

```python
# apps/extraction/app/extractors/pymupdf.py
total_chars = 0
for page in doc:
    total_chars += len(page.get_text("text").strip())

classification = "text" if total_chars >= MIN_TEXT_LENGTH else "image"
```

Here, `image` is a routing label. A short native PDF, a file PyMuPDF fails to open, or a failed text probe can all take the image branch. The heuristic also works at document level. A selectable title or header can send a mixed document down the text route even if its important results are on image-only pages. The classifier gives the rest of the pipeline a cheap decision to start from, but its output says nothing about biomarker coverage.

## Step 2. Give native PDFs two passes

### PyMuPDF reads the text layer

PyMuPDF reopens the PDF and calls `page.get_text("text")` for each page. The extractor keeps the page number and concatenates the text into one document string. It returns `None` if extraction fails or the final stripped text is under 50 characters.

This provides a direct path for reports with a usable text layer. It also gives the final response its preferred text and page representation whenever a PyMuPDF candidate exists.

### pdfplumber recovers table rows

For each page, pdfplumber calls both `extract_text()` and `extract_tables()`. The code flattens table cells into rows using double spaces between cells, then appends the rows to that page’s existing text.

```python
# apps/extraction/app/extractors/pdfplumber.py
text = (page.extract_text() or "").strip()

try:
    tables = page.extract_tables() or []
    table_text = _tables_to_text(tables)
    if table_text:
        text = text + "\n" + table_text if text else table_text
except Exception as te:
    logger.debug(
        "pdfplumber table extraction failed on page %d: %s", i + 1, te
    )
```

A row like `["Hemoglobin", "14.2", "g/dL", "12.0–16.0"]` becomes `Hemoglobin  14.2  g/dL  12.0–16.0`. That gives the downstream parser another representation of which values belong on the same row. A table extraction error on a page leaves the page’s ordinary text available. Appending tables can also repeat information that already appeared in the ordinary text. The tradeoff is more input in exchange for another chance to preserve a row’s structure.

On the text route, the orchestrator calls PyMuPDF and then pdfplumber synchronously. Neither has to fail before the other runs. Each successful result gets its own candidate-processing pass, which can include separate LLM calls before the pipeline reaches the OCR decision.

## Step 3. Decide when to pay for OCR

Each candidate goes through the same processing order. The service masks the full text and page text, optionally normalizes the masked full text with an LLM, extracts biomarker candidates from that full text, and resolves their names and units into normalized records. When the text normalizer fails with a handled error, the pipeline continues with the masked text it already has.

OCR routing checks the results of that work on the text branch.

```mermaid ocr-routing
flowchart TD
    input(["PDF bytes"]) --> probe{"At least 50 extractable characters?"}
    probe -->|"No or probe failed"| direct["Run Mistral OCR"]
    probe -->|"Yes"| local["Run PyMuPDF, then pdfplumber"]
    local --> process["Process successful candidates"]
    process --> check{"Escalation rule met?"}
    check -->|"Yes"| fallback["Try Mistral OCR"]
    check -->|"No"| merge["Merge available biomarkers"]
    direct -->|"OCR succeeded"| processOcr["Process OCR text"]
    direct -->|"OCR failed"| failure(["Extraction failed"])
    fallback -->|"OCR succeeded"| processOcr
    fallback -->|"OCR failed"| remaining{"Any local candidate?"}
    remaining -->|"Yes"| merge
    remaining -->|"No"| failure
    processOcr --> merge
    merge --> score(["Score and return"])
```

*Figure 2. Scans go straight to OCR. On the text route, a failed OCR attempt can leave the local results usable.*

| Text-route outcome | When OCR runs |
| --- | --- |
| Neither parser returns a candidate | Always |
| Exactly one parser returns a candidate | Candidate confidence is below `0.90`, or the candidate is missing a critical marker for a detected panel |
| Both parsers return candidates | Their canonical name sets differ and either one set is empty, more than two names differ, or the differing names account for more than 20% of the union |
| Both parsers return the same canonical name set | The two-candidate branch skips OCR, even if the underlying values differ or both sets are empty |

The two-candidate branch compares **which biomarkers were found**. It collapses occurrences into sets of canonical names, so page placement, readings, units, counts, and reference ranges play no part in this comparison. If one candidate reports hemoglobin as `14.2` and the other reports it as `18.2`, and the name sets otherwise match, that disagreement goes to the merge and quality stages without triggering OCR.

The two cutoffs in the set comparison are strict. In a synthetic example with a union of ten names, two differing names account for exactly 20% and do not trigger OCR on their own. Two differing names out of nine do.

### What the OCR call does

The OCR adapter reads `MISTRAL_API_KEY` and sends the complete PDF as a base64 data URL to the configured Mistral OCR endpoint. The code requests `mistral-ocr-latest` with an HTTP client timeout of 120 seconds. It reads the Markdown from each returned page and builds the same result envelope as the local extractors. Missing credentials, request failure, or empty OCR text yield no OCR candidate.

The original file leaves the extraction service before text masking on this path. Masking applies to the OCR text once it comes back, before the later text-model calls. The same boundary applies when a text PDF escalates to OCR.

## Step 4. Merge the measurements and keep a primary text source

A parser can recover a useful row even when another parser misses it. Selecting a single winning document would discard those rows. The merge instead groups normalized records by **canonical biomarker name and inferred page**.

```mermaid record-merge
flowchart TD
    candidates["Normalized candidate records"] --> location["Infer page and row from candidate text"]
    location --> grouping["Group by canonical name and page"]
    grouping --> count{"One record in group?"}
    count -->|"Yes"| keep["Keep the record and its source"]
    count -->|"No"| resolve["Rank records and check for conflicts"]
    keep --> combined["Merged biomarker records"]
    resolve --> combined
    combined --> quality["Compute merged quality score"]
```

*Figure 3. The unit of reconciliation is a biomarker on a page.*

Page and row annotations are best-effort substring matches against the candidate’s original page text. The search stops at the first matching page. If it finds no page, the record defaults to page 1, and the bounding box remains unset. Because the merge groups by name and page, two true readings of the same marker on the same page can collapse into one group. The grouping also does not split records by unit.

When several records land in the same group, the resolver sorts by the presence of a unit, the presence of a reference range, the record’s confidence, and finally extractor priority. The record confidence comes from biomarker name resolution and may later receive an agreement boost. The raw extractor constants are separate.

```python
# apps/extraction/app/resolver/__init__.py
def candidate_sort_key(c: dict) -> tuple:
    has_unit = 1 if c.get("unit") else 0
    has_ref = 1 if c.get("reference_range") else 0
    conf = c.get("confidence") or 0.0
    priority = get_priority(c.get("extractor", ""))
    return (-has_unit, -has_ref, -conf, priority)
```

For matching value strings, the resolver boosts the selected record’s confidence by `0.05`, capped at `1.0`. For differing values, it records disagreement and checks each competing value against the selected one. For ordinary positive numeric values, a difference greater than 10% of the pair’s average sets `requires_review` inside the merge result. That flag is internal to the richer record shape. The current `NormalizedBiomarker` response model does not declare it.

The final response has two different kinds of provenance. **Document text, pages, and PHI metadata** come from the first available candidate in the fixed order PyMuPDF → pdfplumber → Mistral OCR. **Normalized biomarker records** come from the merge, so a biomarker can come from pdfplumber or OCR while the returned report text comes from PyMuPDF. The final quality score weights completeness (40%), average record confidence (30%), agreement (20%), and consistency (10%). These are implementation heuristics rather than measured accuracy rates.

## Run a local example without uploading a report

From the extraction service directory, use its Python environment to run the following. The example creates a PDF in memory so the file contains no patient data. It calls the classifier and the two local extractors directly.

```python
import fitz

from app.extractors.pdfplumber import extract_with_pdfplumber
from app.extractors.pymupdf import classify_pdf, extract_with_pymupdf

with fitz.open() as doc:
    page = doc.new_page()
    page.insert_text(
        (50, 50),
        "Synthetic lab report | Hemoglobin 14.2 g/dL | Reference 12.0-16.0",
    )
    pdf_bytes = doc.tobytes()

print(classify_pdf(pdf_bytes))
for extract in (extract_with_pymupdf, extract_with_pdfplumber):
    result = extract(pdf_bytes)
    assert result is not None
    print(result["method"], result["page_count"], result["pages"][0]["text"])
```

In a local run, the classifier returned `text` and both extractors returned one page with the same sample line. This example exercises the native path. The repository’s quality and merge tests cover additional pieces, including text versus blank-page classification, single-candidate fallback rules, conflicting values, OCR-only biomarkers, and the same marker on different pages. The two focused test files passed all 25 tests. The tests and example did not make a live OCR request.

```bash
cd /home/Code/DBT/MedicalSaaS/report-SaaS/apps/extraction
.venv/bin/python -m pytest -q tests/test_quality.py tests/test_merge_pipeline.py
```

## What I’d change next

I’d build a small labeled fixture set spanning native text, tables, scans, and mixed PDFs. For each fixture, I’d record expected rows and measure name recall, value/unit accuracy, OCR escalation rate, and end-to-end latency. That would let me evaluate whether always running two native candidates earns its LLM cost, or whether a cheaper first pass could safely decide when a second parser adds value.

I’d test two gaps separately. Mixed PDFs need a way to notice pages whose text layer tells us little about the visible report. Numeric disagreements need a way to compare measurements without assuming that matching name sets imply matching values. Better row provenance would help both, especially when the same biomarker appears twice on one page.

## Interview notes

- **Why run both local parsers?** PyMuPDF gives me native text. pdfplumber adds explicit table rows. I normalize their outputs independently so a measurement captured by either source can survive the merge.
- **What happens if OCR is down?** An image-routed PDF fails if OCR returns no candidate. On the text route, I can continue with the local candidates I already have.
- **How does the pipeline handle disagreement?** Name-set disagreement can trigger OCR. Value disagreement is handled during merging, where completeness and record confidence guide the selection and significant conflicts can trigger an internal review flag.
- **What would you measure before changing the routing?** I’d compare recall and value/unit accuracy by PDF type alongside OCR rate, model calls per report, and latency. An overall score can hide failures on scans or mixed layouts.

## Repository source map

- Entry point and routing are in `apps/extraction/app/routers/extract.py` and `apps/extraction/app/extractors/__init__.py`.
- The adapters are `apps/extraction/app/extractors/{pymupdf,pdfplumber,mistral_ocr}.py`.
- Grouping and conflict rules are in `apps/extraction/app/merge/__init__.py` and `apps/extraction/app/resolver/__init__.py`.
- Candidate quality is in `apps/extraction/app/parsers/quality.py`. Merged quality is in `apps/extraction/app/quality/__init__.py`.
- Tests are in `apps/extraction/tests/test_quality.py` and `apps/extraction/tests/test_merge_pipeline.py`. The repository overview is `ai-doc/04_EXTRACTION_PIPELINE.md`. The article follows the executable routing and merge logic where the overview differs.
