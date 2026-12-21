# How We Put a PHI Boundary in Front of LLMs in a Medical Report Pipeline

A lab report puts two kinds of information on the same page. The extraction model needs the test names, measurements, units, and reference ranges. It usually has no reason to see the patient’s name, date of birth, or medical record number. A single line can contain both kinds of information.

We put a masking step inside the extraction service, before its text-model calls. The service replaces spans it detects as protected health information (PHI) with typed placeholders. This gives the text models less identifying information and keeps enough of the document’s structure for measurement extraction. It is pseudonymization, with a defined scope and failure modes.

## The problem: useful medical text is mixed with identity

The early part of the pipeline works on each extraction candidate. Later stages work from the merged measurements and the chosen source text.

```flow Report processing
Upload PDF
  → extract candidate text and pages
  → detect and mask identifiers in each candidate
  → optionally clean up masked text
  → parse measurements and standardize names and units
  → merge measurements and generate insights
  → optionally index masked report text and derived content for retrieval
```

Layout and labels do useful work. Deleting every line that contains an identifier can also delete the lab value next to it. Leaving the full report intact and asking the model to ignore identifiers still puts those identifiers in the request. Replacing a detected span before the request preserves the surrounding labels, values, and separators.

## Where the masking lives

The extraction service applies the same masking step to every successful candidate, whether it came from embedded text, a table-aware reader, or OCR. Putting the control at candidate preparation gives these routes a common handoff to the text models. Putting it at upload would require a separate strategy for document pixels, and putting it after measurement parsing would leave the parsing request outside the control.

The masker has three responsibilities. It finds candidate spans, reconciles detections from two sources, and substitutes typed placeholders. It runs over the full text and over page text separately. The full-text result feeds text normalization and measurement parsing. Page-level masking produces a separate page representation.

## Presidio with medical false-positive controls

We use Microsoft Presidio with an English language model and recognizers for common identifiers such as names, contact details, locations, and dates. Some spans that look identifying in general prose are useful lab data. The detector therefore applies two domain-specific filters to Presidio’s results.

### Medical whitelist

A small allowlist protects known lab terms and panel names. The comparison uses the full detected span after trimming whitespace and folding case. It helps retain terms such as *hemoglobin* and *lipid panel* when they are misidentified. The list covers known terms and depends on the exact span the detector returned.

### Pure-number filter

Presidio hits that parse as standalone numbers are dropped. This preserves many measurements, but numbers can also be identifiers. The separate pattern layer can still redact numeric values when a label, such as a medical record number, provides additional context. Both decisions trade broad recall for preserving the measurements the product needs.

### Graceful degradation

If Presidio or its language model cannot load, or if its analyzer throws, that layer returns no detections. The regex layer still runs. That keeps processing available with reduced coverage. It also means an unavailable detector does not automatically stop a later text-model call.

## Regexes for medical identifiers

The pattern layer covers formats the general-purpose detector may miss, including labeled medical record numbers, patient identifiers and dates of birth, as well as common contact formats. Where a pattern captures just the value, the masker uses that span and keeps the label. A synthetic example shows the shape of the result. The placeholder here is illustrative.

```text
Before: MRN: 123456
After:  MRN: [MRN_example]
```

Context makes a numeric pattern more useful in a report full of numbers. Its coverage still depends on the wording and formatting the pattern recognizes, which can vary across labs and after OCR.

## Merging the detectors

Both detectors run on the same text. The service keeps Presidio’s detections and adds a regex hit only if it does not overlap a Presidio hit. It then orders the accepted spans by starting position. The merge uses detector precedence rather than comparing scores across detection methods.

That rule makes the decision predictable. It has a cost: a wider regex hit is discarded in full even if Presidio covered only part of it. The merge also does not resolve every possible overlap among hits from the same detector. The precedence rule should not be read as a guarantee that every accepted span is complete or disjoint.

## The token vault: stable masking instead of destructive redaction

The placeholders preserve the detected category and carry a deterministic suffix. For example, synthetic report text can take this shape:

```text
Patient: [PERSON_example]
MRN: [MRN_example]
Hemoglobin: 14.2 g/dL
```

A generic redaction marker would hide the category and make repeated occurrences indistinguishable from unrelated redactions. Typed placeholders retain that structure. The implementation derives the suffix from the exact detected category and text, with no per-vault secret or random input. The in-memory vault keeps a forward and reverse lookup for the entities it encounters. It is not persisted as part of the extraction record.

This is **pseudonymization**. The vault can recover values it has seen, repeat tokens can remain linkable, and the surrounding medical data and missed identifiers can still be sensitive. The placeholder is not encryption or evidence of anonymization.

## Safe span replacement

Detected positions refer to the original string. Replacing a span near the beginning can shift every offset after it, so the masker works from right to left. This keeps earlier offsets valid for disjoint spans. The following pseudocode illustrates the substitution step, with detection and overlap handling treated separately.

```text
Pseudocode — apply already-selected, disjoint spans
result = original text
for each span in descending start order:
    replace span in result with its typed placeholder
return result
```

## Consistency across pages

The page pass shares one vault across all pages. The full-document pass creates its own vault. **Independent vaults still produce the same token for the same exact detected type and text** because token creation is deterministic and does not depend on vault state. Each vault can reverse only mappings it has recorded. Sharing a vault gives the page pass one lookup table across pages. It is not the source of token equality.

Detection still runs independently on the combined text and on each page. A name labeled differently, captured with different boundaries, or changed by formatting can produce a different token. If one pass misses it, that representation may still contain the original text.

## The critical ordering: mask first, then call text LLMs

```flow Masking and model calls
Raw candidate text and pages
  → detect and replace identifiers in both representations
  → optionally normalize the masked full text
  → parse biomarkers from the resulting full text
  → resolve measurement names and units and score the candidate
```

Optional text cleanup uses OpenAI when configured. If cleanup is unavailable or encounters a handled failure, the parser continues with the masked text from before cleanup. Biomarker parsing has a separate provider policy. It tries OpenAI first and can use Mistral when configured, with the same post-masking input. The parser requests structured measurement fields. A structured response and a size limit constrain the exchange but do not validate the input for residual identifiers. There is no second identifier scan between cleanup and biomarker parsing in this path.

## Insights and RAG

The insight model receives a formatted summary of normalized measurements, including values, reference ranges, and statuses. It does not receive the report body as its input.

When a patient identifier is available, the retrieval ingestion step can index masked report text alongside biomarker summaries, individual measurements, and generated insights. Report-text chunks come from the post-masking text. The ingestion step separately reads the retained original text to extract the report date as structured metadata. That date extraction takes place after the extraction pipeline returns. The stored date is separate from the embedded report-text content.

## What is persisted

The extraction response carries both raw and masked text and pages, plus detected values and their tokens. The upstream application stores normalized measurements and extraction metadata. Its summary omits the dedicated full-text, page-body, and detected-value fields, but it stores metadata that can include original candidate text. That write path should therefore be treated as sensitive too.

Retrieval storage is a separate boundary. It holds masked report chunks and derived content associated with a patient’s reports. Those records still contain health information.

## The important limitation: OCR happens before text masking

When a document goes directly to OCR or escalates from the text route, the extraction service sends the original PDF to Mistral OCR. The text detector can only run on the OCR output after the provider responds. The provider therefore receives an unmasked document on this route. The masking order described here applies to the later text normalization and biomarker parsing requests, and its protection depends on what detection found.

## Where the boundary starts and ends {#another-boundary-the-express-masking-middleware-is-not-active}

The upstream application handles report intake and storage. The active masking step lives in the service that prepares text-model inputs. It is specific to that path. The original upload, OCR requests, service responses, and stored diagnostic data each have their own exposure. Changing which fields leave the extraction service or are retained upstream would address a different boundary from masking model input.

## Operational fallback behavior

- If the general-purpose detector is unavailable or its analysis fails, the regex layer remains active.
- If optional text cleanup is skipped or fails in a handled way, biomarker parsing can proceed with masked text before cleanup.
- If biomarker parsing has no usable provider or every provider call fails, it returns no measurements. An empty list can therefore mean a parser or provider failure.
- If retrieval ingestion fails, the extraction response can still succeed.
- If OCR cannot produce a candidate, the text route can use an existing local candidate. The image route needs an OCR candidate to continue.

## A synthetic example across two pages {#how-to-exercise-the-masking-code}

Suppose the detector marks the same invented medical record number on both pages. The example assumes the same detected type and exact text on both pages and uses an illustrative token.

```text
Page 1 before: MRN: 123456 · Hemoglobin: 14.2 g/dL
Page 2 before: MRN: 123456 · Platelets: 220 × 10³/µL

Page 1 after:  MRN: [MRN_example] · Hemoglobin: 14.2 g/dL
Page 2 after:  MRN: [MRN_example] · Platelets: 220 × 10³/µL
```

The measurements and labels survive substitution. If the second page has a different detection boundary, the equality shown in the example may be lost even if both references are to the same patient.

## The design in one diagram

```flow Native PDF masking pipeline
Native text PDF
  → run the two local readers and prepare each successful candidate
  → detect identifiers, reconcile spans, and substitute typed placeholders
  → optionally clean up the masked text and parse biomarkers
  → compare local candidates and try OCR when the routing rule fires
  → if OCR returns text, prepare it through the same masking and parsing steps
  → merge measurements and optionally index masked text and derived content
```

## What worked well

The main design gain was making the order of operations explicit. The same candidate preparation step sits between every extractor and the text models. The detector filters and typed tokens keep masking focused on spans while preserving the report structure. A deterministic precedence rule also makes it possible to investigate why a detector’s result survived or was dropped.

## What this implementation does not claim

Masking reduces the amount of identifying text in the downstream requests when detection succeeds. It does not establish detection recall, remove all identifying context, or anonymize the report. It does not cover the external OCR input or make raw service responses and stored metadata safe to expose. The implementation described here does not establish a compliance outcome.

## Closing thought

The next changes I would test are reducing raw text and detected values in responses and stored metadata, comparing local or preprocessed OCR with the current external route, and measuring detector misses and false positives on labeled report layouts. I would also evaluate document-scoped placeholders where token equality only needs to survive within one report. These are proposed changes. The current implementation has the boundaries described above.
