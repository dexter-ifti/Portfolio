# SEO implementation report

The changes build on the existing Next.js 14.1 App Router and portfolio content. Public project URLs and the visual layout are preserved. The release makes the HTML resume indexable and serves the alternate PDF with a noindex header while preserving the download.

| Area | Files and changes |
| --- | --- |
| Identity and share metadata | `constants/profile.ts`, `lib/seo.ts`, `app/layout.tsx`, and page entry points share the name, origin, profile links, titles, descriptions, canonical links, and Open Graph and X fields. The homepage has a visible “Taha Iftikhar” heading. |
| Structured data | `components/JsonLd.tsx` safely serializes the graph. The home graph has a `ProfilePage`, `Person`, and `WebSite`. Project pages describe the visible case study as `CreativeWork`, reference source code where there is a repository, reuse the person ID, and emit breadcrumbs. Blog articles emit `BlogPosting` and breadcrumbs. |
| Crawl and routing | `app/robots.ts` replaces `public/robots.txt`. `app/sitemap.ts` uses the existing project catalog and the shared published collection. Alias redirects and optional preview headers are in `next.config.js`. The old skills route is a routing-level 308 to its existing homepage section. `app/not-found.tsx` offers real navigation on 404s. |
| Projects and assets | `constants/index.ts` carries descriptive titles and selected project share-image paths. `app/project/[name]/page.tsx` uses server-rendered case-study text and Next Image with responsive sizes, reserved dimensions, an eager priority hero, and lazy gallery images. It filters the hero duplicate and replaces the old image loader. `public/social/` has five 1200 × 630 JPEGs in the existing dark palette with the portfolio avatar. Two smaller WebP avatar variants preserve the original asset URL. |
| Blog and linking | `constants/blogs.ts`, `components/blog.tsx`, `app/blog/`, and `lib/highlight.ts` provide explicit draft and published states, article metadata, dates, an author byline, a table of contents for three or more sections, related work, source links, RSS, and server-side syntax highlighting. No article was published. The first published article will add the blog index and article URLs to the sitemap. |
| Accessibility and integrations | `app/globals.css`, `app/page.tsx`, `components/navbar.tsx`, and the project and resume pages add or improve landmark focus, headings, text labels, contrast, anchor offsets, and reduced-motion support. `components/CalEmbed.tsx` only loads `components/BookingCalendar.tsx` when opened and exposes a direct booking link. `components/githubstats.tsx` fetches near the viewport, keeps reserved space, and supports retry. `components/workexp.tsx` drops the second web font. The resume keeps its open and download links and loads the inline PDF through the `components/ResumePreview.tsx` disclosure. |
| Analytics | Existing OpenPanel screen-view collection is limited to known public paths on the production origin. Full URL queries, fragments, and referrer paths are removed. No provider, conversion event, account setting, or consent workflow was added. |
| Regression checks | `scripts/check-seo.mjs` and `npm run check:seo` inspect a running build without adding a test dependency. Checks cover statuses, sitemap inventory, robots, canonical links, title and description uniqueness, social image responses, author references, internal anchors, RSS, draft indexability, and missing routes. |

One dependency was added to both existing lockfiles, `highlight.js@11.11.1`. Its supported language modules run on the server and provide highlighted, escaped HTML for the typed code blocks. No framework or hosting migration took place.

Run the production checks from the repository.

```bash
npm ci
npm run build
npm run start -- -p 4177
# In another terminal
npm run check:seo -- http://localhost:4177
```

For another nonproduction host, set `SITE_INDEXING=disabled` while building and running it. Vercel preview builds also use the noindex headers when `VERCEL_ENV=preview`. If the deployment uses another provider, set the explicit flag or use access controls and verify the public headers. Keep live release routes crawlable so crawlers can see any noindex directives. [Next.js 14 metadata](https://nextjs.org/docs/14/app/building-your-application/optimizing/metadata) · [Next.js 14 generateStaticParams](https://nextjs.org/docs/14/app/api-reference/functions/generate-static-params)

Run the crawl check before merging or publishing. It is suitable as a single build-and-start job in the existing deployment pipeline if that pipeline exposes a predeploy hook. Both Lighthouse scenarios and accessibility automation are useful at release time. A Lighthouse CI score gate would add browser setup and expose the release to run-to-run variation. Establish several stable runs before enforcing any lab-performance threshold. [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci)
