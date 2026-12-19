import assert from "node:assert/strict";

const base = new URL(process.argv[2] ?? "http://localhost:3000");
const preferred = "https://ifti.engineer";
const preview = process.env.SEO_EXPECT_PREVIEW === "1";
const fetched = new Map();
const failures = [];

function get(path) {
  if (!fetched.has(path)) {
    fetched.set(path, fetch(new URL(path, base), { redirect: "manual", signal: AbortSignal.timeout(15000) }));
  }
  // Multiple checks may share the response body.
  return fetched.get(path).then((response) => response.clone());
}

async function check(label, run) {
  try {
    await run();
  } catch (error) {
    failures.push(`${label}: ${error.message}`);
  }
}

function attributes(tag) {
  return Object.fromEntries(Array.from(tag.matchAll(/([\w:-]+)="([^"]*)"/g), ([, name, value]) => [name, value]));
}

function metadata(html, key, value) {
  return (html.match(/<meta\b[^>]*>/g) ?? [])
    .map(attributes)
    .find((tag) => tag[key] === value)?.content;
}

function pathsFrom(html) {
  return [...html.matchAll(/<a\b[^>]*?\bhref="([^"]+)"/g)].map(([, href]) => href.replaceAll("&amp;", "&"));
}

function sitemapUrl(path) {
  return new URL(path, preferred).href;
}

const robots = await get("/robots.txt");
const sitemap = await get("/sitemap.xml");
const xml = await sitemap.text();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url));
const paths = new Set(urls.map((url) => url.pathname));
const projectListing = await (await get("/project")).text();
const blogListing = await (await get("/blog")).text();
const projectPaths = new Set(pathsFrom(projectListing).filter((href) => href.startsWith("/project/")));
const articlePaths = new Set(pathsFrom(blogListing).filter((href) => href.startsWith("/blog/") && href !== "/blog/feed.xml"));
const expected = new Set(["/", "/project", "/resume", ...projectPaths, ...articlePaths]);
if (articlePaths.size) expected.add("/blog");
const internalLinks = new Set();
const titles = new Set();
const descriptions = new Set();

await check("robots", async () => {
  assert.equal(robots.status, 200);
  const content = await robots.text();
  const groups = [];
  let group;
  for (const line of content.split(/\r?\n/)) {
    const directive = line.match(/^\s*(user-agent|allow|disallow):\s*([^#]*?)\s*(?:#.*)?$/i);
    if (!directive) continue;
    const [, name, value] = directive;
    const field = name.toLowerCase();
    if (field === "user-agent") {
      if (!group || group.rules.length) {
        group = { agents: [], rules: [] };
        groups.push(group);
      }
      group.agents.push(value.toLowerCase());
    } else if (group) {
      group.rules.push({ field, value });
    }
  }

  const wildcard = groups.filter(({ agents }) => agents.includes("*"));
  assert.ok(wildcard.some(({ rules }) => rules.some(({ field, value }) => field === "allow" && value === "/")));
  for (const agent of ["*", "googlebot", "bingbot"]) {
    const rules = groups.filter(({ agents }) => agents.includes(agent)).flatMap((group) => group.rules);
    assert.ok(!rules.some(({ field, value }) => field === "disallow" && value === "/"), `${agent} is blocked`);
  }

  const sitemapDirectives = [...content.matchAll(/^Sitemap:\s*(\S+)/gim)].map(([, url]) => url);
  assert.deepEqual(sitemapDirectives, [sitemapUrl("/sitemap.xml")]);
});

await check("sitemap", () => {
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get("content-type"), /xml/);
  assert.ok(projectPaths.size > 0, "project listing has no crawlable detail links");
  assert.equal(urls.length, paths.size, "duplicate sitemap URLs");
  assert.deepEqual([...paths].sort(), [...expected].sort());
  for (const url of urls) assert.equal(url.href, sitemapUrl(url.pathname));
});

for (const path of [...expected, ...(!articlePaths.size ? ["/blog"] : [])]) {
  await check(path, async () => {
    const response = await get(path);
    assert.equal(response.status, 200);
    const html = await response.text();
    const noindex = path === "/blog" && !articlePaths.size;
    assert.equal((html.match(/<h1(?:\s[^>]*)?>/g) ?? []).length, 1, "expected one H1 in initial HTML");
    assert.match(html, /<html\s[^>]*lang="en"/);
    assert.match(html, /<main\b[^>]*id="main-content"/);
    const canonicalTags = (html.match(/<link\b[^>]*>/g) ?? []).map(attributes).filter((tag) => tag.rel === "canonical");
    assert.deepEqual(canonicalTags.map(({ href }) => href), [sitemapUrl(path)]);
    assert.equal(metadata(html, "property", "og:url"), sitemapUrl(path));
    assert.equal(/noindex/i.test(metadata(html, "name", "robots") ?? ""), noindex);
    assert.equal(/noindex/i.test(response.headers.get("x-robots-tag") ?? ""), preview);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    const description = metadata(html, "name", "description");
    assert.ok(title && !titles.has(title), "missing or duplicate title");
    assert.ok(description && !descriptions.has(description), "missing or duplicate description");
    titles.add(title);
    descriptions.add(description);
    assert.ok(metadata(html, "property", "og:title"));
    assert.equal(metadata(html, "property", "og:description"), description);
    assert.equal(metadata(html, "name", "twitter:card"), "summary_large_image");
    const image = metadata(html, "property", "og:image");
    assert.ok(image, "missing share image");
    assert.ok(metadata(html, "property", "og:image:alt"), "missing share-image alt text");
    assert.equal(image, metadata(html, "name", "twitter:image"));
    const imageUrl = new URL(image);
    assert.equal(imageUrl.origin, preferred);
    const imageResponse = await get(imageUrl.pathname);
    assert.equal(imageResponse.status, 200);
    assert.match(imageResponse.headers.get("content-type"), /^image\//);
    const hasCloudflareEmailDecoder = /<script\b[^>]*src="\/cdn-cgi\/scripts\/[^"]+\/cloudflare-static\/email-decode\.min\.js"/.test(html);
    for (const href of pathsFrom(html)) {
      const url = new URL(href, new URL(path, preferred));
      if ([preferred, base.origin].includes(url.origin)) {
        // This edge-injected placeholder becomes a mailto link in the browser.
        if (hasCloudflareEmailDecoder && url.pathname === "/cdn-cgi/l/email-protection" && url.hash) continue;
        if (url.hash) internalLinks.add(url.pathname + url.hash);
        internalLinks.add(url.pathname);
      }
    }

    const type = path === "/" ? "ProfilePage" : projectPaths.has(path) ? "CreativeWork" : articlePaths.has(path) ? "BlogPosting" : undefined;
    if (type) {
      const blocks = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)];
      const graph = blocks.flatMap(([, json]) => JSON.parse(json)["@graph"]);
      const entity = graph.find((item) => item["@type"] === type);
      assert.ok(entity, `missing ${type} structured data`);
      assert.equal(entity.url, sitemapUrl(path));
      assert.equal((entity.author ?? entity.mainEntity)["@id"], `${preferred}/#person`);
      if (type !== "ProfilePage") assert.ok(graph.some((item) => item["@type"] === "BreadcrumbList"));
    }
    if (path === "/") assert.match(html, /<h1[^>]*>Taha Iftikhar<\/h1>/);
  });
}

await check("RSS feed", async () => {
  const feed = await get("/blog/feed.xml");
  assert.equal(feed.status, 200);
  assert.match(feed.headers.get("content-type"), /^application\/rss\+xml/);
  const body = await feed.text();
  assert.match(body, /<rss version="2.0"/);
  assert.deepEqual(
    [...body.matchAll(/<guid isPermaLink="true">([^<]+)<\/guid>/g)].map(([, url]) => new URL(url).pathname).sort(),
    [...articlePaths].sort(),
  );
});

for (const path of ["/missing-seo-probe", "/project/missing-seo-probe", "/blog/missing-seo-probe"]) {
  await check(path, async () => {
    assert.equal((await get(path)).status, 404);
  });
}

await check("trailing slash redirect", async () => {
  const response = await get("/project/");
  assert.equal(response.status, 308);
  assert.equal(new URL(response.headers.get("location"), base).pathname, "/project");
});

await check("legacy skills redirect", async () => {
  const response = await get("/skills");
  assert.equal(response.status, 308);
  const location = new URL(response.headers.get("location"), base);
  assert.equal(location.pathname + location.hash, "/#technical-skills");
});

await check("query canonical", async () => {
  const response = await get("/project?utm_source=seo-check");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.ok((html.match(/<link\b[^>]*>/g) ?? []).map(attributes).some(({ rel, href }) => rel === "canonical" && href === sitemapUrl("/project")));
});

await check("resume PDF", async () => {
  const pdf = await get("/TahaResume.pdf");
  assert.equal(pdf.status, 200);
  assert.match(pdf.headers.get("content-type"), /^application\/pdf/);
  assert.match(pdf.headers.get("x-robots-tag") ?? "", /noindex/);
});

for (const link of internalLinks) {
  await check(`internal link ${link}`, async () => {
    const url = new URL(link, base);
    const response = await get(url.pathname);
    assert.equal(response.status, 200);
    if (url.hash) {
      const id = decodeURIComponent(url.hash.slice(1));
      const ids = [...(await response.text()).matchAll(/\bid="([^"]+)"/g)].map(([, value]) => value);
      assert.ok(ids.includes(id), `missing fragment #${id}`);
    }
  });
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`SEO checks passed for ${paths.size} sitemap URLs, ${internalLinks.size} internal targets, and ${articlePaths.size} article URLs.`);
}
