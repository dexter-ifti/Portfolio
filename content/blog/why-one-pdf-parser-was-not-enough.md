# Why One PDF Parser Was Not Enough for Our Medical Report Pipeline

A lab report can look perfectly readable in a PDF viewer and still be hard to parse. A person can follow a row from a test name to its result, unit, and reference range. The extraction code has to recover that relationship from the file. In a native PDF, those columns may flatten into an awkward text sequence. On a scanned page, the same row may exist only as pixels.

That distinction shaped the medical report pipeline I built. PyMuPDF reads the embedded text. pdfplumber gives the same document a second pass with explicit table extraction. Mistral OCR handles scans and acts as a third source when the native results give the pipeline a reason to escalate. On the text route, the pipeline can keep useful measurements from multiple candidates even when their text representations differ.

A single native parser would be cheaper, but it would miss rows that only the table-aware pass recovers. Sending every report to OCR would handle scans and add a provider dependency even for PDFs with usable text. I used two local readers on the text route and made OCR conditional. The examples below use synthetic data.

## Architecture at a glance

The application hands the extraction service a file reference and a job identifier. The extraction service fetches the PDF, runs the local readers, and decides whether to call OCR. The OCR provider receives the original PDF. Text cleanup and biomarker parsing receive report text after the candidate has passed through [the masking step](/blog/phi-boundary-for-llms). The response carries structured measurements and extraction quality back to the application.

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

The extractor envelope includes a fixed confidence field. Routing a single candidate uses a coverage and completeness score computed after parsing. The response reports another score computed after merging. The fixed extractor field is separate from both.

## Step 1. Classify by extractable text

The pipeline opens the file with PyMuPDF and probes every page. It sums the length of each page’s stripped text and takes the text route at **50 characters or more**.

Here, `image` is a routing label. A short native PDF, a file PyMuPDF fails to open, or a failed text probe can all take the image branch. The heuristic also works at document level. A selectable title or header can send a mixed document down the text route even if its important results are on image-only pages. The classifier gives the rest of the pipeline a cheap decision to start from, but its output says nothing about biomarker coverage.

## Step 2. Give native PDFs two passes

### PyMuPDF reads the text layer

PyMuPDF reopens the PDF and reads the embedded text page by page. It keeps one-based page numbers and joins the text into a document string. A failed read or fewer than 50 characters of joined, stripped text yields no candidate.

This provides a direct path for reports with a usable text layer. It also gives the final response its preferred text and page representation whenever a PyMuPDF candidate exists.

### pdfplumber recovers table rows

For each page, pdfplumber reads the ordinary text and separately detects tables. The adapter drops empty cells, joins the remaining cells with double spaces, and appends the resulting rows to that page’s existing text. It also rejects a candidate whose joined, stripped text is shorter than 50 characters.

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

The OCR adapter sends the original PDF to Mistral as a document payload. It collects the returned Markdown page by page and gives it the same candidate shape as the local output. If OCR is unconfigured, the request fails, or the returned text is empty, there is no OCR candidate. That stops the image route. On the text route the service can still merge any local results it already has.

Sending the whole document keeps OCR in charge of page reconstruction. It also adds a remote dependency, transmits the unmasked PDF, and can add latency. The returned text passes through masking before text-model calls. This boundary is the same whether the file went directly to OCR or escalated later.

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

In a multi-record group with at most one distinct nonempty value string, the resolver boosts the selected record’s confidence by 0.05, capped at 1.0. If the group has competing values, it retains the winner and evaluates the disagreements. For positive numeric readings, a difference greater than 10% of the pair’s average sets an internal review flag. The response does not expose that flag. The [quality and reconciliation article](/blog/designing-a-quality-driven-extraction-system) walks through a synthetic conflict and the scoring consequences.

The final response has two different kinds of provenance. **Document text, pages, and PHI metadata** come from the first available candidate in the fixed order PyMuPDF → pdfplumber → Mistral OCR. **Normalized biomarker records** come from the merge, so a biomarker can come from pdfplumber or OCR while the returned report text comes from PyMuPDF. The final quality score weights completeness (40%), average record confidence (30%), agreement (20%), and consistency (10%). These are implementation heuristics rather than measured accuracy rates.

## Run a local example without uploading a report

This standalone Python example uses the public PyMuPDF and pdfplumber libraries. It builds a one-page PDF in memory and reads the embedded text with both libraries. Neither API credentials nor the extraction service are required.

```python
from io import BytesIO

import pdfplumber
import pymupdf

sample = "Synthetic report | Hemoglobin 14.2 g/dL | Reference 12.0-16.0"

with pymupdf.open() as document:
    page = document.new_page()
    page.insert_text((48, 72), sample)
    pdf = document.tobytes()

with pymupdf.open(stream=pdf, filetype="pdf") as document:
    native_text = document[0].get_text("text").strip()
    extractable_chars = sum(len(page.get_text("text").strip()) for page in document)

with pdfplumber.open(BytesIO(pdf)) as document:
    layout_text = (document.pages[0].extract_text() or "").strip()

assert extractable_chars >= 50
assert sample in native_text and sample in layout_text
```

The simple line is a baseline: both readers should recover it and the text probe clears the routing threshold. It does not exercise table detection or OCR. To evaluate the value of the second pass, use rows in which column ordering matters and compare the recovered name, reading, unit, and range together.

## What I’d change next

I’d build a small labeled fixture set spanning native text, tables, scans, and mixed PDFs. For each fixture, I’d record expected rows and measure name recall, value/unit accuracy, OCR escalation rate, and end-to-end latency. That would let me evaluate whether always running two native candidates earns its LLM cost, or whether a cheaper first pass could safely decide when a second parser adds value.

I’d test two gaps separately. Mixed PDFs need a way to notice pages whose text layer tells us little about the visible report. Numeric disagreements need a way to compare measurements without assuming that matching name sets imply matching values. Better row provenance would help both, especially when the same biomarker appears twice on one page.

## Where the extra pass earns its cost {#interview-notes}

Running both native readers on every text-route document gives the merge a second chance to recover a row, at the cost of a second extraction and potentially a second set of model calls. A cheaper cascade could run the table-aware pass only after weak first-pass results. That would need a signal for missing rows: a first pass can look structurally tidy while omitting a measurement altogether.

Using OCR as the default is another plausible design if scans dominate. For these inputs, a comparison would need to count the incremental measurements OCR recovers, the remote calls it adds, and which documents leave the service as original PDFs.

## What each stage owns {#repository-source-map}

The extractor owns reconstruction of page text. The candidate processor owns masking and interpretation. The routing decision uses candidate evidence before OCR, while the merge and report scorer act on the results that actually came back. Keeping those responsibilities separate makes it possible to change a reader or a routing rule and measure the effect at the right stage.
