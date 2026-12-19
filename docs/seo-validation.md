# SEO validation report

## HTTP, HTML, and crawl checks

The release passed the production build, ESLint, and the repository HTTP crawl check against a local production server. The crawl found 15 sitemap URLs and 35 unique internal link targets including anchors. All listed routes returned 200, declared the requested canonical, and lacked a production noindex directive. The empty blog returned 200 with `noindex, follow` and stayed outside the sitemap. All three draft URLs returned 404. Its RSS feed returned valid XML with zero articles. The HTML resume was indexable and the PDF returned 200 and an explicit noindex header. A standard XML parser read the sitemap and RSS documents separately from the HTML assertions.

The query-string version of the project listing canonicalized to the clean URL. A trailing slash and the old skills route returned 308. A local request with the www host received a 308 to the HTTPS apex and preserved the query. Missing top-level, project, and blog paths returned 404. Production origin and edge redirects still need the release check after deployment.

An isolated preview build added one temporary article to exercise publication. Its 17 sitemap URLs and 40 internal targets passed under the preview-header expectation. The article and blog index entered the XML, the RSS feed contained exactly one item, and preview routes returned `X-Robots-Tag: noindex, nofollow`. The test also confirmed article highlighting, an on-page table of contents, and reciprocal project links without JavaScript. The release contains zero published articles.

Chromium and axe tested six routes at 320 px and 1440 px in both themes, covering the homepage, project listing, LedgerFlow, HealthLab, resume, and blog. No automated violations, page errors, or horizontal overflow were reported in 24 views after contrast and accessible-name fixes. The skip link moved keyboard focus to the main content, and the theme switch worked on both viewport sizes. The homepage and LedgerFlow case study remained readable and linked with JavaScript disabled. A browser interaction run confirmed that the calendar stayed off the network until opened and could collapse. The direct Cal.com URL returned 200. Mocked GitHub responses confirmed rate-limit messaging and successful retry without an initial offscreen request. The inline resume preview was verified by keyboard and loaded the PDF only after opening. The download and no-JavaScript fallback also passed.

## Structured data, previews, and outbound links

| Check | Result |
| --- | --- |
| Route metadata and OG images | The crawl checked unique titles and descriptions, self-canonicals, Open Graph and X metadata, absolute matching image URLs, alt text, and HTTP 200 image responses. Five new JPEG cards are 1200 × 630. The default image and portfolio layouts were visually inspected. |
| JSON-LD | The route checker parsed every indexable home and project graph. The fixture verified article author references and breadcrumbs. Schema.org Validator reported zero errors and zero warnings for the homepage and LedgerFlow code snippets. |
| Google Rich Results Test | Code was submitted for the homepage and LedgerFlow. The service returned “Something went wrong” and requested sign-in. Google rich-result eligibility is unverified. |
| Social platforms | Local browser and crawler checks confirmed the HTML metadata and image files. LinkedIn and X need the public release URLs for platform preview verification. |
| Broken links | The production-only Youse demo returned 404. The incoming catalog already excluded it. The live TinyQueue sharing PNG returned 404 and is replaced by a dedicated card. All checked local internal targets resolved. Of 22 unique outbound URLs in the implementation crawl, 20 returned 200 and two declined automated checking. |
| Outbound exceptions | LinkedIn responded 999 and LeetCode 403 to the automated client. Those are crawler-access results. The user-provided profile URLs were retained. The cache project's API docs now use the endpoint's final slash path. Streaker and the X profile redirect to their hosts' preferred URLs and respond successfully. |

[Schema.org Validator](https://validator.schema.org/) · [Google Rich Results Test](https://search.google.com/test/rich-results) · [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/).

## Performance measurements

Lighthouse 12.8.2 ran with headless Chrome and its default simulated-mobile and preset desktop configurations. The before build used the incoming working tree and the after build used a local production start on the same workstation. Each table cell is a single lab observation. The live homepage is recorded separately because it includes network, hosting, and content differences. PageSpeed Insights API returned HTTP 429 for anonymous quota. No field data or INP estimate is reported.

| Route | Profile | Performance score | LCP | TBT | CLS | Transferred |
| --- | --- | --- | --- | --- | --- | --- |
| Homepage | Mobile | 95 → 99 | 2.55 s → 2.16 s | 118 ms → 0 ms | 0.000 → 0.000 | 270.9 KiB → 220.3 KiB |
| Homepage | Desktop | 100 → 100 | 0.54 s → 0.51 s | 0 ms → 0 ms | 0.000 → 0.000 | 269.6 KiB → 220.3 KiB |
| LedgerFlow | Mobile | 96 → 100 | 2.74 s → 1.88 s | 6 ms → 0 ms | 0.000 → 0.000 | 495.9 KiB → 277.8 KiB |
| LedgerFlow | Desktop | 100 → 100 | 0.53 s → 0.50 s | 0 ms → 0 ms | 0.000 → 0.000 | 456.2 KiB → 290.0 KiB |
| Resume | Mobile | 97 → 98 | 2.16 s → 2.18 s | 0 ms → 16 ms | 0.060 → 0.000 | 344.5 KiB → 197.8 KiB |
| Resume | Desktop | 94 → 100 | 0.46 s → 0.46 s | 0 ms → 0 ms | 0.145 → 0.000 | 405.4 KiB → 197.8 KiB |

The live homepage baseline recorded **2.93 s LCP on mobile** (CLS 0.000, TBT 60 ms, 277.0 KiB transferred, performance score 93) and **1.50 s LCP on desktop** (CLS 0.000, TBT 0 ms, 295.1 KiB transferred, performance score 92).

The build's initial JavaScript estimate was 101 kB on the homepage in both builds and decreased from 105 kB to 97.8 kB for project detail. The network savings on the homepage coincided with deferring GitHub, splitting the calendar, removing the extra font family, and using the smaller avatar. Project image transfer dropped after responsive sizes, filter removal, and the duplicate screenshot fix. A sample optimized LedgerFlow image returned WebP, 14,482 bytes, and a public one-hour cache header. Hashed framework assets retain the framework's immutable caching. Fixed-path share images revalidate under Next's default public-file behavior.

After release, check the real-user 75th percentile for LCP ≤ 2.5 s, INP ≤ 200 ms, and CLS ≤ 0.1 on mobile and desktop. TBT is a lab diagnostic for main-thread blocking. Search Console may need enough traffic before field reports appear. [Core Web Vitals](https://web.dev/articles/vitals) · [PageSpeed Insights](https://pagespeed.web.dev/)

## Production deployment verification

On 20 December 2026 (IST), Vercel deployed the SEO release from GitHub `master`. The public crawl passed with 15 indexable sitemap URLs, including 12 project details, and 35 internal targets. The live robots file returned 200 and advertised `https://ifti.engineer/sitemap.xml`. The crawler found the expected canonical on every checked HTML route, including the bare URL canonical on a tracking-query variant. The empty blog remained noindex and outside the sitemap.

The apex HTTP, trailing-slash, and legacy skills redirects returned 308. The existing HTTPS www redirect returned 307 to the HTTPS apex. HTTP www continued to use two hops. Unknown project and blog routes returned 404. Cloudflare emitted three protected contact links, which the browser restored as working email links.

Requests with LinkedIn and X crawler user agents retrieved the expected titles, descriptions, and images for the homepage, LedgerFlow, HealthLab, TinyQueue, and Streaker. The five live card files decoded as 1200 × 630 JPEGs. LinkedIn Post Inspector requested a login, and the X preview interface was unavailable in the unauthenticated check. In-platform rendering remains unverified.
