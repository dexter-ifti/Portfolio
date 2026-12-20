# How We Put a PHI Boundary in Front of LLMs in a Medical Report Pipeline

Medical lab reports are useful inputs for language models—and risky ones. A single report can contain a patient name, date of birth, medical record number, phone number, email address, address, doctor’s name, and other identifiers next to the lab values an AI system actually needs.

In this project, the solution was not to ask the model to “ignore personal information.” The solution was to put a deterministic masking step in the extraction pipeline before text reaches the biomarker-extraction and text-normalization providers.

This article follows the implementation in `apps/extraction/app/phi` and `apps/extraction/app/extractors/__init__.py`. It describes what the code actually enforces, including the boundaries it does not yet cover.

## The problem: useful medical text is mixed with identity

The report-processing flow is:

```flow Report processing
Upload PDF
  → extract text
  → detect and mask PHI
  → normalize OCR/text artifacts
  → ask an LLM for structured biomarkers
  → canonicalize names, units, and statuses
  → generate insights
  → optionally embed the masked report for RAG
```

An LLM helps because reports are inconsistent. A document may say `Hemoglobin`, `Hb`, or `HGB`; values and reference ranges may appear in different layouts; scanned documents may need OCR.

But the LLM does not need the patient’s identity to extract measurements. The design decision was:

> Extract text locally, replace detected identifiers with stable placeholders, and pass only masked text into text-based LLM calls.

That boundary is implemented in the Python extraction service—not in a prompt instruction and not in the frontend.

## Where the masking lives

The implementation is split into four Python modules:

```text
apps/extraction/app/phi/
├── __init__.py
├── presidio.py
├── regex_fallback.py
└── tokenizer.py
```

The public pipeline is:

```python
from .presidio import PHIEntity, detect_with_presidio, PRESIDIO_AVAILABLE
from .regex_fallback import detect_with_regex
from .tokenizer import TokenVault, mask_pages, mask_text
```

Two detectors are used:

1. Presidio, backed by spaCy’s `en_core_web_sm`, for general entities.
2. Project-specific regular expressions for medical report identifiers that general NER may miss.

The result sets are merged before replacement.

## Presidio with medical false-positive controls

Presidio is initialized with an English spaCy engine. Its configured entity types are:

```python
PHI_ENTITIES = [
    "PERSON",
    "PHONE_NUMBER",
    "EMAIL_ADDRESS",
    "DATE_TIME",
    "LOCATION",
    "US_SSN",
    "US_DRIVER_LICENSE",
    "CREDIT_CARD",
    "IP_ADDRESS",
    "NRP",
    "MEDICAL_LICENSE",
    "US_PASSPORT",
]
```

The analyzer uses a score threshold of `0.4`. The spaCy configuration ignores labels such as `CARDINAL`, `PERCENT`, `ORDINAL`, `QUANTITY`, `MONEY`, and `TIME`. This matters for lab reports because reports contain many numbers, quantities, and percentages. Treating all of them as identity data would remove the clinical signal.

### Medical whitelist

A general NER model can misclassify clinical terms. The code therefore keeps a whitelist containing terms such as:

```python
MEDICAL_WHITELIST = {
    "hemoglobin", "hba1c", "fasting glucose", "creatinine",
    "bilirubin", "albumin", "triglycerides", "platelets",
    "sodium", "potassium", "vitamin d", "tsh", "free t4",
    "alt", "ast", "wbc", "rbc", "esr", "crp", "egfr",
    "complete blood count", "lipid panel", "liver function",
    "renal panel", "thyroid panel", "metabolic panel",
}
```

If the detected text, after trimming and lowercasing, is in this set, it is not masked.

### Pure-number filter

Presidio results that parse as a float are skipped:

```python
def _is_pure_number(text: str) -> bool:
    cleaned = text.strip()
    try:
        float(cleaned)
        return True
    except ValueError:
        return False
```

This protects ordinary laboratory values from becoming identity tokens merely because they were classified as numeric entities.

### Graceful degradation

Presidio initialization is wrapped in exception handling. If Presidio or the spaCy model cannot load, the detector sets `PRESIDIO_AVAILABLE = False` and returns no Presidio entities. The regex layer still runs.

That is useful availability behavior, but it is not equivalent to full detector coverage: losing Presidio leaves only the medical-specific patterns.

## Regexes for medical identifiers

General NER is not enough for fields such as `MRN: 123456`, `PID: ABC-1234`, or `DOB: 01/15/1990`. The regex layer defines patterns for:

| Entity type | What the pattern recognizes |
|---|---|
| `MRN` | MRN, MR#, and medical-record labels followed by 4–12 digits |
| `PATIENT_ID` | Patient ID, PID, and Pt. ID followed by an alphanumeric identifier |
| `DOB` | DOB or Date of Birth followed by a date |
| `SSN` | Social Security Number-shaped digit groups |
| `AADHAAR` | Twelve-digit Aadhaar-shaped groups |
| `PHONE` | Indian and US phone formats |
| `EMAIL` | Email addresses |
| `AGE` | Age or Aged followed by a numeric age |
| `ADDRESS` | Number plus a street-style suffix |
| `DOCTOR_NAME` | Dr./Doctor followed by a capitalized name |
| `PATIENT_NAME` | Patient Name/Name followed by a capitalized name |

The patterns use capturing groups so the value is replaced rather than the label. For example:

```text
MRN: 123456
→
MRN: [MRN_<hash>]
```

The label remains available to the downstream parser.

## Merging the detectors

Both detectors can recognize the same span. The merge rule gives Presidio priority on overlap:

```python
def detect_phi(text: str) -> list[PHIEntity]:
    presidio_entities = detect_with_presidio(text)
    regex_entities = detect_with_regex(text)

    merged = list(presidio_entities)
    for regex_ent in regex_entities:
        if not any(
            _spans_overlap(regex_ent.start, regex_ent.end, p.start, p.end)
            for p in presidio_entities
        ):
            merged.append(regex_ent)

    merged.sort(key=lambda e: e.start)
    return merged
```

The overlap check is:

```python
def _spans_overlap(s1: int, e1: int, s2: int, e2: int) -> bool:
    return s1 < e2 and s2 < e1
```

So the policy is simple:

```text
Presidio match exists → keep Presidio
No Presidio overlap   → add the regex match
```

## The token vault: stable masking instead of destructive redaction

The implementation does not replace every value with generic `[REDACTED]`. It creates typed tokens:

```text
Patient: [PERSON_3f7a8c12]
MRN: [MRN_4c0f9a91]
DOB: [DOB_1e923b42]
Hemoglobin: 14.2 g/dL
```

Tokens are generated from a SHA-256 digest of the entity type and original text:

```python
def _generate_token(entity_type: str, text: str) -> str:
    digest = hashlib.sha256(
        f"{entity_type}:{text}".encode()
    ).hexdigest()[:8]
    return f"[{entity_type}_{digest}]"
```

The `TokenVault` stores both directions in memory:

```python
class TokenVault:
    def __init__(self) -> None:
        self._token_to_original: dict[str, str] = {}
        self._original_to_token: dict[str, str] = {}

    def tokenize(self, entity_type: str, original_text: str) -> str:
        key = f"{entity_type}:{original_text}"
        if key in self._original_to_token:
            return self._original_to_token[key]

        token = _generate_token(entity_type, original_text)
        self._token_to_original[token] = original_text
        self._original_to_token[key] = token
        return token

    def detokenize(self, token: str) -> str | None:
        return self._token_to_original.get(token)
```

This provides:

- deterministic tokens for the same entity type and value within a vault;
- separate namespaces for different entity types;
- a reversible lookup while the vault is alive;
- no need to send the original value in the token.

The current extraction flow does not persist the vault as a database artifact.

## Safe span replacement

Masking replaces entities from the end of the string toward the beginning:

```python
for entity in reversed(entities):
    token = vault.tokenize(entity.entity_type, entity.text)
    masked = masked[:entity.start] + token + masked[entity.end:]
```

Reverse-order replacement prevents an earlier, length-changing replacement from invalidating offsets for entities later in the document.

## Consistency across pages

Names and identifiers often repeat on every page. A new vault per page would produce different tokens for the same value. `mask_pages()` creates one vault and passes it through all pages:

```python
def mask_pages(pages: list[dict]) -> tuple[list[dict], TokenVault, list[dict]]:
    vault = TokenVault()
    masked_pages: list[dict] = []
    all_entities: list[dict] = []

    for page in pages:
        page_num = page.get("page", 0)
        text = page.get("text", "")
        masked, vault, entities = mask_text(text, vault)
        masked_pages.append({"page": page_num, "text": masked})

        for entity in entities:
            entity["page"] = page_num
            all_entities.append(entity)

    return masked_pages, vault, all_entities
```

That produces consistent output:

```text
Page 1: Patient [PERSON_3f7a8c12]
Page 2: Patient [PERSON_3f7a8c12]
```

## The critical ordering: mask first, then call text LLMs

The enforcement point is `_process_candidate()` in `apps/extraction/app/extractors/__init__.py`:

```python
def _process_candidate(result: dict, method: str) -> dict:
    from app.phi import mask_text, mask_pages
    from app.parsers import extract_biomarkers_llm

    masked_text, _, full_entities = mask_text(result["text"])
    masked_pages, _vault, _page_entities = mask_pages(result["pages"])

    # Text normalization receives masked_text.
    masked_text, norm_provider = normalizer.normalize(masked_text, doc_id=method)

    # Biomarker parsing also receives masked_text.
    parsed = extract_biomarkers_llm(masked_text, hints)
```

The actual order is:

```flow Masking and model calls
raw extracted text
  → mask_text()
  → mask_pages()
  → text normalization LLM
  → biomarker extraction LLM
  → canonical normalization and quality scoring
```

The provider fallback cannot bypass masking. The biomarker parser tries OpenAI first and Mistral second, but both receive the already-masked string.

The parser uses OpenAI structured outputs with a strict JSON schema containing `name`, `value`, `unit`, `reference_min`, and `reference_max`. It also limits the payload to `MAX_INPUT_CHARS = 18_000`. That limit controls request size; the privacy control is the earlier masking step.

## Insights and RAG

Clinical insights are generated from normalized biomarker records rather than the original report. The insight prompt receives values, reference ranges, and statuses.

When a `patient_id` is provided, RAG ingestion receives `masked_text`:

```python
await asyncio.to_thread(
    ingest_extraction,
    patient_id=req.patient_id,
    upload_id=req.upload_id,
    extraction_id=None,
    masked_text=masked_full_text,
    biomarkers=normalized,
    insights=insight_dicts,
    report_date=report_date,
)
```

The report text is split into 500-character chunks with 100-character overlap and embedded with OpenAI’s `text-embedding-3-small`. Biomarker summaries, individual biomarkers, and clinical insights are also stored as chunks.

The report date is a deliberate exception in the data flow: it is parsed from raw text into a structured date field before masking, while the embedded report content remains masked. The code comment says this is necessary because masking may strip dates needed for the structured field.

## What is persisted

The API-side `buildRawData()` stores useful audit metadata but omits full text and page bodies:

```typescript
return {
  extractedAt: new Date().toISOString(),
  method: data.method,
  confidence: data.confidence,
  pageCount: data.page_count,
  phiEntitiesCount: data.phi_entities_count,
  biomarkersCount: data.normalized_biomarkers.length,
  parsedBiomarkers: data.parsed_biomarkers,
  insights: data.insights,
  metadata: data.metadata,
};
```

The RAG path separately stores masked report chunks in `document_chunks`.

But the extraction service response model includes both `text` and `masked_text`, and `PHIEntityRecord` includes the detected original `text` plus its token. Therefore the service response and its consumers remain sensitive. Masking protects the outbound text-LLM path; it does not replace authorization, private storage, encryption, access logging, or response minimization.

## The important limitation: OCR happens before text masking

The implementation has a boundary that needs to be stated precisely.

For image-based PDFs, `extract_pdf()` sends the original PDF bytes to Mistral OCR:

```python
if pdf_type == "image":
    ocr_result = await extract_with_mistral_ocr(pdf_bytes)
```

The OCR client base64-encodes the complete PDF and calls the Mistral OCR endpoint. Text masking can only happen after OCR returns extracted text.

Therefore the accurate guarantee is:

> No unmasked extracted text is sent to the biomarker-extraction or text-normalization LLM calls.

It is not accurate to claim that no unmasked patient data reaches any external AI provider, because OCR receives the original PDF when OCR is required. That is the difference between a precise security claim and an overbroad one.

## Another boundary: the Express masking middleware is not active

The repository contains `apps/api/src/middleware/phiMask.ts`, but the active extraction masking implementation is the Python module under `apps/extraction/app/phi`. The Express app does not register a PHI-masking middleware in `app.ts`.

There is also a `packages/phi-masks` package containing pattern files, but the extraction pipeline shown above imports `app.phi`. The live masking path described here is therefore the Python implementation.

This is an important architectural lesson: a security control is real only where the data actually flows through it. In this project, that enforcement point is `_process_candidate()`.

## Operational fallback behavior

The implementation keeps extraction available when optional dependencies fail:

- If Presidio cannot load, regex detection still runs.
- If neither configured LLM provider is available, biomarker extraction returns an empty list.
- If text-normalization providers fail, the pipeline records failure metadata and continues with already-masked, unnormalized text.
- If RAG ingestion fails, the extraction endpoint logs the failure and still returns extraction results.

The key requirement for a fallback is that it must preserve the privacy boundary. The text fallbacks do. The OCR path is the explicit pre-mask exception.

## How to exercise the masking code

The masking functions can be called directly inside the extraction-service environment:

```python
from app.phi import mask_text, mask_pages

raw = """Patient Name: John Doe
MRN: 12345678
DOB: 01/15/1990
Hemoglobin: 14.2 g/dL
"""

masked, vault, entities = mask_text(raw)

print(masked)
print(entities)
print(vault.size)
```

For page consistency:

```python
pages = [
    {"page": 1, "text": "Patient Name: John Doe\nMRN: 12345678"},
    {"page": 2, "text": "Patient Name: John Doe\nHemoglobin: 14.2 g/dL"},
]

masked_pages, vault, entities = mask_pages(pages)
```

The output metadata includes entity type, offsets, matched text, confidence, detector source, token, and page when masking pages.

## The design in one diagram

```flow Native PDF masking pipeline
Native text PDF
  → PyMuPDF + pdfplumber
  → quality/discrepancy decision
  → optional Mistral OCR fallback
  → extracted text + pages
  → Presidio + medical regex detectors
  → overlap merge, Presidio first
  → deterministic TokenVault tokens
  → masked text and pages
  → text normalization / biomarker extraction / RAG chunks
```

## What worked well

The implementation has several strong choices:

1. **The boundary is structural.** Text LLM functions receive `masked_text`; privacy is not delegated to the prompt.
2. **Detection is layered.** General NER catches broad entities while regexes cover report-specific identifiers.
3. **False positives are addressed explicitly.** The medical whitelist and numeric filter protect clinical content.
4. **Overlap handling is deterministic.** Presidio wins on overlapping spans and regex fills gaps.
5. **Tokens preserve structure.** Typed placeholders are more useful than deleting labeled fields.
6. **Cross-page consistency is built in.** One vault is shared across `mask_pages()`.
7. **RAG follows the masked representation.** Report-text embeddings use `masked_text`.

## What this implementation does not claim

This is one privacy control in a larger medical-data system, not a complete compliance solution.

Based on the repository code, the accurate claims are:

- It masks detected text before text normalization and biomarker-extraction LLM calls.
- It uses Presidio plus regex fallback and deterministic in-memory tokens.
- It sends masked report text into report-text RAG ingestion and embeddings.
- It still sends original PDF bytes to Mistral OCR when OCR is needed.
- It returns raw extracted text and detected entity values in the extraction response.
- It relies on other controls for authentication, authorization, storage protection, service-to-service security, and auditability.

That precision makes the design easier to defend. Security stories are stronger when they say exactly what the code enforces—and exactly where the boundary ends.

## Closing thought

Do not make the LLM responsible for protecting the data it is being sent.

Give the model the smallest representation that still supports the task. In this project, that meant extracting the report locally, detecting PHI with two complementary strategies, replacing identifiers with deterministic typed tokens, and making masked text the input to the text-based AI stages.

The next hardening steps are also visible in the code: address the pre-mask OCR boundary, minimize sensitive response fields, and add focused tests for repeated entities, overlap handling, medical whitelisting, numeric-value preservation, and provider-call payloads.
