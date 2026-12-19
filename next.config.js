const isPreview = process.env.VERCEL_ENV === "preview" || process.env.SITE_INDEXING === "disabled";

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    minimumCacheTTL: 3600,
    domains: [
      "leetcard.jacoblin.cool",
      "github-readme-stats.vercel.app",
      "github-readme-streak-stats.herokuapp.com",
      "avatars.githubusercontent.com",
      "repository-images.githubusercontent.com",
      "github.com",
      "cdn2.thecatapi.com",
    ],
  },
  async redirects() {
    return [
      {
        source: "/skills",
        destination: "/#technical-skills",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.ifti.engineer" }],
        destination: "https://ifti.engineer/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    if (isPreview) {
      return [{
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      }];
    }

    return [{
      source: "/TahaResume.pdf",
      headers: [{ key: "X-Robots-Tag", value: "noindex" }],
    }];
  },
};

module.exports = nextConfig;
