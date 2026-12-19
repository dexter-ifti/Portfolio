# SEO audit for ifti.engineer

On 19 December 2026 (IST), the audit covered the live site and a production build of the pre-change working tree. Production and the working tree were already different. The production results establish the public baseline. The local build is the baseline for performance comparisons.

## Route inventory

| Public URL | Live response and initial HTML |
| --- | --- |
| `/` | 200. The H1 was “Taha.” The initial HTML included the work and project listings. Seven headings were H1s. |
| `/project` | 200. Twelve crawlable project detail URLs had 200 responses. |
| `/project/[name]` | 200 on all twelve known slugs. The named case studies were present in the initial HTML. An unknown slug returned 200 with no H1. |
| `/blog` | 200. The page had no published articles and appeared in the sitemap. |
| `/blog/[slug]` | An unknown-slug probe returned 404. The baseline repository had no article route. |
| `/resume` | 200. The page included PDF access. The local PDF was 192,363 bytes. |
| `/skills` | 200 with no H1. The local page attempted to redirect to the homepage skills section. |
| `/hackathons` | 404. It was listed in the live sitemap. |
| Unknown top-level route | 404. |
| `/robots.txt`, `/sitemap.xml` | Both 200. The robots sitemap pointer used `ifti.tech`, while the XML listed URLs on `ifti.engineer`. |

The project paths checked were `healthlab-medical-ai-reviewer`, `ledgerflow-invoice-processing`, `tinyqueue`, `streaker`, `mini-cursor`, `paypulse`, `customizable-caching-api`, `pencraft`, `social-media-api`, `task-manager-api`, `url-shortener`, and `currency-converter`. All are kept. The site is Next.js App Router 14.1.0. The public response was served through Cloudflare. The repository had prerendered project detail routes and server-rendered main content. The local unknown project slug already returned 404.

## Issues and recommended fixes

| Priority | Issue and affected route | Evidence | Fix | Expected benefit |
| --- | --- | --- | --- | --- |
| High | Wrong discovery endpoint, sitewide | Live robots pointed to `https://ifti.tech/sitemap.xml`. | Generate robots and sitemap URLs from one origin. Check the merged Cloudflare response at launch. | Crawlers can find the current sitemap. |
| High | Missing canonical tags, home, projects, blog, resume | Zero canonical links on the audited live pages. `/project?utm_source=audit` returned 200. | Make every indexable page self-canonical and omit tracking parameters from the canonical. | Clearer duplicate URL consolidation and reporting. |
| High | Unknown project paths could return 200 | `/project/missing-audit-probe` was 200 in production and already 404 in the incoming local build. | Retain closed static params and test the status in the release build. | Missing routes stay out of search. |
| Medium | Sitemap listings and date signals, `/sitemap.xml` | Seventeen entries included a 404 and an empty blog. All shared the same millisecond timestamp. | Include indexable inventory only and use actual article dates. | Accurate discovery and change signals. |
| Medium | Identity and heading hierarchy, `/` | Seven live H1s included work and project names. The first used only “Taha.” The incoming local markup had reduced this to a single H1. | Put the full name in the single H1 and keep section and card headings subordinate. | Easier page scanning and clearer identity. |
| Medium | Sparse metadata and missing entity markup, sitewide | Live pages had titles and descriptions, but the canonical and JSON-LD were missing. The local router replaced parent social fields on several child routes, leaving some without an image. | Reuse typed route metadata and add profile, project, and future article JSON-LD. | Consistent snippets, previews, and authorship references. |
| Medium | Missing sharing image, `/project/tinyqueue` | The live `og:image` request for `/tinyqueue.png` returned 404. The homepage social image lacked a dedicated identity layout. | Provide a default identity card and feature cards with real dimensions. | Verifiable previews when URLs are shared. |
| Medium | Thin blog and absent publication infrastructure, `/blog` | Empty public index, draft entries in source, and no RSS or article template. | Make the empty index noindex and wire the published collection to articles, internal links, RSS, and sitemap. | Avoids indexing an empty page while preparing article discovery. |
| Medium | Initial dependency and image work, home and project pages | GitHub fetched on mount. The calendar SDK shipped with its disclosure component. Project images used a hydration-dependent filter with no responsive sizes. The work date loaded a second font family. | Defer the requests, split the calendar, use responsive Next Image, and reuse the monospace stack. | Less upfront work and more predictable image rendering. |
| Medium | Accessibility and mobile contrast, sitewide and `/project` | The pre-final browser pass found a desktop branding label mismatch and project tag text at 2.41:1 in the light theme. | Align the link's accessible name with its text, fix tag contrast, and add a skip link with visible focus. | Better keyboard, speech input, and light-theme usability. |
| Medium | Old external project demo, live project inventory | `https://youse-ai-task.vercel.app/` returned 404. The incoming project catalog had already removed it. | Keep the stale demo link out of the new deployment. | Avoids dead portfolio referrals. |
| Low | Redirect normalization, `www`, `/skills` | Apex HTTP redirected with 308. HTTPS www used 307, and HTTP www took two hops. Trailing slash used 308. `/skills` sent 200 HTML. | Serve a 308 for the legacy path and use a single permanent normalization rule at the edge. | Cleaner migration and fewer hops. |
| Low | Resume preview and caching, `/resume` | An eager PDF iframe could load before it was needed. Local desktop CLS was 0.145 in the baseline run. The live HTML revalidated and robots was cached for four hours at the edge. | Reserve preview space after explicit disclosure, retain direct PDF access, and recheck edge rules after deployment. | Less contention with the resume's HTML and reliable release verification. |
| Low | Raw analytics URL properties, current OpenPanel integration | The browser SDK reports full page and referrer URLs by default. | Limit existing screen views to known production paths and strip query, fragment, and referrer path. | Reduces data collected from URL parameters. |

No critical issue was observed in the sampled live crawl. Crawl eligibility and actual indexing are different measurements. Account-level indexing, search performance, Core Web Vitals field data, manual actions, and security reports require account access. The audit relied on first-party guidance for canonicalization, JavaScript rendering, and profile eligibility. [Google SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) · [JavaScript SEO](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) · [Canonicalization](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) · [ProfilePage guidance](https://developers.google.com/search/docs/appearance/structured-data/profile-page)
