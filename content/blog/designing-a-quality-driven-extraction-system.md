# A PDF Parsed Successfully. How Did I Decide Whether to Trust the Result?

In Report SaaS, a successful PDF parse can still leave me with two different readings for the same row. PyMuPDF might produce one value, pdfplumber another. One might recover a unit or reference range the other missed. Both might return text and still overlook a measurement.

I built the extraction pipeline around three decisions. **Does this report need another extraction pass? Which record should survive when sources disagree? How should the final report describe the quality of the result?** Each decision uses different evidence. Conflating them would make the system harder to debug and the word “confidence” harder to explain.

[The previous article](/blog/why-one-pdf-parser-was-not-enough) follows a PDF through the three extractors. This one starts at the point where the pipeline has candidate outputs to compare.

## From extracted text to three separate decisions

On the text route, the service runs PyMuPDF and pdfplumber sequentially. Each successful extractor produces a candidate with its own text and pages. The service masks the text, optionally normalizes it with an LLM, parses biomarker tuples, then resolves names and units. That gives the orchestrator normalized records it can compare. Differences in raw text formatting matter only to the extent that they influence those records.

```mermaid extraction-quality-decisions
flowchart TD
    native["Run both native extractors"] --> candidates["Normalize each successful candidate"]
    candidates --> route{"Escalate to OCR?"}
    route -->|"Yes"| ocr["Try Mistral OCR"]
    route -->|"No"| enrich["Infer page for each record"]
    ocr -->|"Add successful OCR candidate"| enrich
    ocr -->|"OCR failed"| remaining{"Any local candidates?"}
    remaining -->|"Yes"| enrich
    remaining -->|"No"| failure["Extraction failed"]
    enrich --> merge["Group and resolve records"]
    merge --> score["Score the merged report"]
```

*Figure 1. The text route makes its OCR decision before it groups measurements or computes the final report score. If OCR fails and no local candidate exists, extraction fails.*

## 1. Compare biomarker coverage to decide whether to run OCR

The two-candidate branch compares sets of canonical biomarker names. Canonicalization matters here. If the two candidates label the same test differently but both names resolve to the same canonical name, the spelling difference disappears from the comparison.

Here is the decision logic for two local candidates, excerpted from `extract_pdf()` with the condition wrapped for readability:

```python
set_py = {b["canonical_name"] for b in pymupdf_candidate["normalized_biomarkers"]}
set_pl = {b["canonical_name"] for b in pdfplumber_candidate["normalized_biomarkers"]}

if set_py != set_pl:
    sym_diff = set_py.symmetric_difference(set_pl)
    union_len = len(set_py.union(set_pl))

    if (
        (len(set_py) == 0 or len(set_pl) == 0)
        or len(sym_diff) > 2
        or (union_len > 0 and (len(sym_diff) / union_len) > 0.2)
    ):
        run_ocr = True
```

The symmetric difference includes names found by either candidate alone. Using the union as the denominator lets a small number of missing names matter more on a small report. The absolute cutoff can still trigger OCR on a larger report.

| Synthetic comparison | Result |
| --- | --- |
| Same names, different readings | No OCR from this rule. Value disagreement is handled later. |
| Two differing names out of ten | No OCR. The rule requires more than 20%. |
| Two differing names out of nine | Try OCR. The fraction exceeds 20%. |
| Three differing names out of twenty | Try OCR. The absolute count exceeds two. |
| One empty set and one nonempty set | Try OCR. |
| Both sets empty | No OCR from this branch. The sets are equal. |

The other branches use different signals. With **zero** local candidates, the service tries OCR. With **one** local candidate, it calls `should_fallback()`. OCR runs when that candidate’s score is below `0.90` or when the candidate quality result lists any expected critical markers as missing. An image-classified PDF goes straight to OCR. On the text route, a successful OCR attempt adds a candidate to the merge, while a failed attempt leaves any existing local candidates in place.

The consequence is easy to miss. Two thin candidates can agree on the same name set and skip OCR, even when a single candidate with those results would have escalated. Also, both outputs pass through a shared parsing and normalization pipeline. Agreement is evidence, with the possibility of shared errors.

## 2. Use candidate quality when there is only one local result

With a single local candidate, the pipeline has no second name set to compare. It scores the result using three dimensions:

| Component | Weight | What it checks |
| --- | --- | --- |
| Panel coverage | 45% | Found markers against expected markers for detected panels. The candidate scorer weights critical markers at `1.0` and optional markers at `0.4`. |
| Structural completeness | 30% | Fraction of records with a name, an accepted value, a unit, and a reference range. The implementation counts the string `"0"` as failing its value-presence check. |
| Critical-marker coverage | 25% | Fraction of expected critical markers found, with a separate list of any missing names. |

The candidate scorer infers panels from which canonical names it found. For panels with at least two expected entries, finding two is enough to infer the panel. If it detects no panels, the coverage and critical components default to `1.0`. Structural completeness still contributes its own score. In this code, “critical marker” means an important expected member of a panel. The missing-marker list concerns coverage of the report.

There are three more numbers worth keeping straight. PyMuPDF, pdfplumber, and OCR put fixed `confidence` fields of `0.95`, `0.88`, and `0.75` in their extractor envelopes. That field is separate from the candidate score above. Each normalized biomarker also has its own name-resolution confidence. The resolver uses that **record-level** confidence when it ranks competing records.

## 3. Resolve disagreement at the measurement level

The merge groups records by **canonical name and inferred page**. The page comes from a best-effort substring search over each candidate’s original page text. The merge key excludes units, row index, and bounding box. The same marker on two different pages can survive as two records. Two actual measurements on the same page can fall into one group.

If the group contains one record, the merge keeps it with its source and sets `agreement=True`. In that case the flag means there was no competing record in the group. For a group with multiple records, the resolver applies this sort order:

```python
# apps/extraction/app/resolver/__init__.py
has_unit = 1 if c.get("unit") else 0
has_ref = 1 if c.get("reference_range") else 0
conf = c.get("confidence") or 0.0
priority = get_priority(c.get("extractor", ""))
return (-has_unit, -has_ref, -conf, priority)
```

A record with a unit ranks ahead of one without a unit. Next comes a reference range, then higher name-resolution confidence. Only when those signals tie does the resolver prefer **PyMuPDF → pdfplumber → Mistral OCR**. A pdfplumber record can therefore win even though the response’s primary text and pages still come from PyMuPDF. The orchestrator separately picks primary document text using the same fixed extractor order.

If the nonempty value strings match, the chosen record gets a `0.05` confidence boost, capped at `1.0`. If the values differ, the resolver keeps the selected record’s value and sets `agreement=False`. It checks each competing value against the winner. For ordinary positive numbers, a difference greater than 10% of their average also sets `requires_review=True`. There is a small absolute tolerance when the average is zero, and differing nonnumeric values are treated as significant.

```mermaid measurement-disagreement
flowchart LR
    group["Records for one biomarker and page"] --> rank["Rank by field presence, confidence, and priority"]
    rank --> compare{"Value strings match?"}
    compare -->|"Yes"| boost["Keep winner and boost confidence"]
    compare -->|"No"| conflict["Keep winner and record disagreement"]
    conflict --> review{"Significant difference?"}
    review -->|"Yes"| flag["Set internal review flag"]
    review -->|"No"| retain["Keep disagreement without review flag"]
```

*Figure 2. A selected value and a review flag can coexist. Selection provides a result while preserving a signal about that result inside the merge.*

The resolver can also copy missing unit or reference-range data and merge metadata from other candidates. It records the participating sources and the selected extractor. The FastAPI `NormalizedBiomarker` response schema does not declare `requires_review`, so the flag available within `extract_pdf()` does not itself create an operator review workflow.

## 4. Score the merged report using four dimensions

The merged quality engine receives the final records, the primary candidate’s raw text, and the original groups from before resolution. Keeping those groups matters. Once the resolver picks a winner, the final rows alone would conceal how far apart the competing readings were.

| Dimension | Weight | Evidence used |
| --- | --- | --- |
| Completeness | 40% | Expected panel markers versus found markers. Panel inference uses raw-text keywords or a sufficient subset of expected canonical names. Critical markers receive more weight. |
| Extraction confidence | 30% | Mean confidence of the selected biomarker records. A missing or falsy record confidence uses `0.8`. |
| Agreement | 20% | Original values for each merged record’s name and page. For numeric groups with positive mean, the code uses `1 - (max - min) / mean`, with a lower bound of zero. A group with only one usable value gets full agreement credit. |
| Consistency | 10% | A small set of lipid relationships, checked when the relevant values are present. For example, the implementation compares total cholesterol with the sum of its component estimates. |

The endpoint exposes the overall score as its extraction confidence alongside the quality breakdown. It is a weighted heuristic. A score of `0.90` says how the records performed under these rules. It does not represent an observed 90% probability of correctness.

One edge case makes the distinction concrete. When there are no merged biomarkers and no panel can be inferred, the score can be `1.0` because each dimension takes its default. An empty result therefore needs its own check if the score is ever used as an acceptance gate. The merged score is calculated after OCR routing and does not send the report back for another extraction attempt.

## Reproduce one conflict without a PDF or provider account

Run this from `apps/extraction` using the service’s Python environment. Both synthetic records have the same unit, range, and confidence, so the extractor priority is the deciding factor.

```python
from app.merge import merge_biomarkers
from app.quality import score_merged_extraction

base = {
    "canonical_name": "hemoglobin",
    "page": 1,
    "unit": "g/dL",
    "reference_range": "12.0-16.0",
    "confidence": 0.95,
}
native = {**base, "value": "14.2", "extractor": "pymupdf"}
table = {**base, "value": "18.2", "extractor": "pdfplumber"}

record, = merge_biomarkers([[native], [table]])
quality = score_merged_extraction([record], "Complete Blood Count", [[native, table]])

print(record["value"], record["selected_from"], record["requires_review"])
print(quality.agreement_score, quality.completeness_score, quality.overall_score)
```

```text
14.2 pymupdf True
0.7531 0.1786 0.6071
```

The difference is `4.0 / 16.2`, about 24.7%, so it triggers the internal review flag. The report-level agreement component is about `0.7531`. The CBC label also lets the scorer infer expected markers, which is why completeness is low even though a record was selected with `0.95` confidence.

I verified the example against the repository implementation. All 25 tests in `tests/test_quality.py` and `tests/test_merge_pipeline.py` passed locally. They exercise individual quality and merge rules, including classification, single-candidate fallback, value conflicts, and multi-page grouping. The verification did not call live OCR.

## What I’d measure before changing the rules

I would start with labeled report rows and break down results by document layout. The first metrics I’d track are marker recall, exact value-and-unit accuracy, and how often OCR actually recovers missing or corrected measurements. That would tell me whether the routing thresholds trade extra OCR calls for meaningful gains.

I would also add regression cases for equal name sets with conflicting values, two empty candidates, and distinct same-page readings that share a name. Each example tests a different assumption baked into the current pipeline. A separate response-contract test could establish whether a future review interface receives the evidence it needs.

## Interview rehearsal

**Why compare canonical names instead of raw text?** The two extractors represent layout differently. Comparing normalized names tells me whether one path found a measurement the other missed. It also gives me a clear place to explain what the routing check overlooks, including values and repeated occurrences.

**Does the higher-priority extractor always win?** Priority breaks ties after unit presence, reference range presence, and per-record confidence. For report text, the orchestrator independently uses the first available extractor in its fixed order.

**What happens if both extractors identify the same biomarker but disagree on the number?** If the full name sets agree, that discrepancy does not trigger OCR. The resolver selects a record, marks the values as differing, and can set an internal review flag. The final scorer still sees both readings.

**How would you know the quality score reflects correctness?** I would compare score ranges against labeled reports and inspect marker recall, value accuracy, and unit accuracy within each range. I’d also explicitly check for empty output and coverage failures. Two extractors agreeing is useful evidence, especially when the original readings are preserved, but a labeled source is how I would measure correctness.

## Source map

- `apps/extraction/app/extractors/__init__.py` contains candidate preparation, OCR routing, inferred page and row, merge orchestration, and primary text selection.
- `apps/extraction/app/parsers/quality.py` computes candidate quality and the single-candidate fallback decision.
- `apps/extraction/app/merge/__init__.py` groups records. `apps/extraction/app/resolver/__init__.py` ranks candidates and handles disagreements.
- `apps/extraction/app/quality/__init__.py` computes the report-level score. `apps/extraction/app/panel_detection/__init__.py` and `apps/extraction/app/validators/__init__.py` supply panel and consistency rules.
- `apps/extraction/app/routers/extract.py` and `apps/extraction/app/models/schemas.py` show which fields are returned across the API boundary.
