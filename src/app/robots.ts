import type { MetadataRoute } from "next";

// Private board. Crawlers only spent Appwrite reads; nothing here should be indexed.
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", disallow: "/" }] };
}
