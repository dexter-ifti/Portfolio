# A PDF Parsed Successfully. How Did I Decide Whether to Trust the Result?

In the medical report pipeline I built, a successful PDF parse can still leave me with two different readings for the same row. PyMuPDF might produce one value, pdfplumber another. One might recover a unit or reference range the other missed. Both might return text and still overlook a measurement.

I built the extraction pipeline around three decisions. **Does this report need another extraction pass? Which record should survive when sources disagree? How should the final report describe the quality of the result?** Each decision uses different evidence. Conflating them would make the system harder to debug and the word “confidence” harder to explain.

[The PDF extraction article](/blog/why-one-pdf-parser-was-not-enough) follows a PDF through the three extractors. This one starts at the point where the pipeline has candidate outputs to compare.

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

This pseudocode shows the two-candidate decision. It takes sets of normalized names as input, independent of how the extractor represents a page.

```text
Pseudocode — compare two local candidates
if left names equal right names:
    skip OCR
otherwise:
    differing = names found on exactly one side
    total = names found on either side
    try OCR if either side is empty
        or count(differing) > 2
        or count(differing) / count(total) > 0.20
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

The other branches use different signals. With **zero** local candidates, the service tries OCR. With **one** local candidate, OCR runs when the candidate score is below 0.90 or when any expected critical marker is missing. An image-classified PDF goes straight to OCR. On the text route, a successful OCR attempt adds a candidate to the merge, while a failed attempt leaves any existing local candidates in place.

Comparing raw text would react to harmless formatting and layout differences. Comparing normalized names makes routing about coverage and ignores values, units, page numbers, and repeated occurrences. Two thin candidates can agree and skip OCR even when one candidate with those results would escalate. The shared parser and name resolver also give the local readers a way to make the same mistake.

## 2. Use candidate quality when there is only one local result

With a single local candidate, the pipeline has no second name set to compare. It scores the result using three dimensions:

| Component | Weight | What it checks |
| --- | --- | --- |
| Panel coverage | 45% | Found markers against expected markers for detected panels. The candidate scorer weights critical markers at `1.0` and optional markers at `0.4`. |
| Structural completeness | 30% | Fraction of records with a name, an accepted value, a unit, and a reference range. The implementation counts the string `"0"` as failing its value-presence check. |
| Critical-marker coverage | 25% | Fraction of expected critical markers found, with a separate list of any missing names. |

The candidate scorer infers panels from which canonical names it found. For panels with at least two expected entries, finding two is enough to infer the panel. If it detects no panels, the coverage and critical components default to `1.0`. Structural completeness still contributes its own score. In this code, “critical marker” means an important expected member of a panel. The missing-marker list concerns coverage of the report.

The candidate score answers whether it is worth trying another extractor. Name-resolution confidence belongs to a single measurement and describes the match to a canonical marker name. It is useful for ranking records, but a strong name match says little about whether the adjacent number was parsed correctly. The extractor’s fixed confidence field is separate from both.

## 3. Resolve disagreement at the measurement level

The merge groups records by **canonical name and inferred page**. The page comes from a best-effort substring search over each candidate’s original page text. The merge key excludes units, row index, and bounding box. The same marker on two different pages can survive as two records. Two actual measurements on the same page can fall into one group.

If a group contains one record, the merge keeps it with its source and marks it as agreeing. For a singleton that flag means there was no competing reading. For a group with multiple records, the resolver ranks candidates in this order:

1. Prefer a record with a unit.
2. Prefer a record with a reference range.
3. Prefer higher record-level name-resolution confidence.
4. Break ties in the order PyMuPDF, pdfplumber, then Mistral OCR.

Choosing one parser for the whole document would throw away rows recovered only by the other parser. Averaging conflicting readings would manufacture a value no extractor reported. Ranking at the measurement level retains one observed value and makes the tie-break explainable. A pdfplumber record can win even if the returned report text comes from PyMuPDF, because the primary document text is chosen separately by fixed extractor order.

For a group with multiple records, at most one distinct nonempty value string counts as agreement. The winner gets a confidence boost of 0.05, capped at 1.0. When values disagree, the resolver retains the selected reading and compares the alternatives against it. For positive numbers, a difference greater than 10% of the pair’s average sets an internal review flag. The comparison uses a small absolute tolerance for a zero average and treats differing nonnumeric values as significant. It compares the values without checking unit compatibility as part of that comparison.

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

The resolver can fill missing units or reference ranges from other candidates and keeps source information internally. The current response omits the internal review flag. A human review workflow would need a response contract that exposes both the signal and enough evidence to investigate it.

## 4. Score the merged report using four dimensions

The merged quality engine receives the final records, the primary candidate’s raw text, and the original groups from before resolution. Keeping those groups matters. Once the resolver picks a winner, the final rows alone would conceal how far apart the competing readings were.

| Dimension | Weight | Evidence used |
| --- | --- | --- |
| Completeness | 40% | Expected panel markers versus found markers. Panel inference uses raw-text keywords or a sufficient subset of expected canonical names. Critical markers receive more weight. |
| Extraction confidence | 30% | Mean confidence of the selected biomarker records. A missing or falsy record confidence uses `0.8`. |
| Agreement | 20% | Compares the original values for each merged record’s name and page. For a numeric group with a positive mean, the score is `1 - (max - min) / mean`, floored at zero. Zero or one usable value gets full credit. If the values cannot all be parsed as numbers, matching strings get full credit and differing strings get half. |
| Consistency | 10% | Two lipid relationships are checked when the relevant numeric measurements are available. One compares total cholesterol with the sum of its components, using estimated VLDL where applicable. These are fixed arithmetic checks, not a general validation of medical plausibility. |

The endpoint exposes the overall score as its extraction confidence alongside the quality breakdown. It is a weighted heuristic. A score of `0.90` says how the records performed under these rules. It does not represent an observed 90% probability of correctness.

One edge case makes the distinction concrete. When there are no merged biomarkers and no panel can be inferred, the score can be `1.0` because each dimension takes its default. An empty result therefore needs its own check if the score is ever used as an acceptance gate. The merged score is calculated after OCR routing and does not send the report back for another extraction attempt.

## Reproduce one conflict without a PDF or provider account

Consider two synthetic readings with the same name, page, unit, reference range, and name-resolution confidence. The only differences are the values and the extractors that found them.

| Extractor | Hemoglobin, page 1 | Unit | Reference range | Name-resolution confidence |
| --- | --- | --- | --- | --- |
| PyMuPDF | 14.2 | g/dL | 12.0–16.0 | 0.95 |
| pdfplumber | 18.2 | g/dL | 12.0–16.0 | 0.95 |

The extractor tie-break retains 14.2. The difference is 4.0 and the mean is 16.2. Dividing gives about 24.7%, above the 10% threshold for the internal review flag. The group’s agreement score is about 0.7531 because the report scorer subtracts that fraction from 1. These two calculations use the same inputs to answer different questions. One decides whether to flag the disagreement. The other measures its contribution to the report score.

If the report text identifies a complete blood count (CBC), the scorer expects other markers too. With just this measurement, the completeness component is 0.1786 and the overall score is 0.6071. Selection of a winner with high name-match confidence still leaves both a coverage gap and evidence of disagreement.

## What I’d measure before changing the rules

I would start with labeled report rows and break down results by document layout. The first metrics I’d track are marker recall, exact value-and-unit accuracy, and how often OCR actually recovers missing or corrected measurements. That would tell me whether the routing thresholds trade extra OCR calls for meaningful gains.

I would also add regression cases for equal name sets with conflicting values, two empty candidates, and distinct same-page readings that share a name. Each example tests a different assumption baked into the current pipeline. A separate response-contract test could establish whether a future review interface receives the evidence it needs.

## What each signal can tell you {#interview-rehearsal}

The routing rule detects gaps in marker names. The resolver picks one value per inferred name and page. The report scorer measures completeness and disagreement after the merge. One score could be simpler to display, but using it to do all three jobs would hide the distinction between missing a marker, disagreeing on its value, and lacking a second source for comparison.

## What a downstream reviewer would need {#source-map}

To use the result in a downstream workflow, I would show marker coverage, conflicting readings, and evidence for the selected value separately. I would require an explicit empty-output check before using a report score as any kind of acceptance gate. The current implementation returns the report quality breakdown. Exposing per-record conflicts and defining review behavior would be separate product and engineering work.
