import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

// The static export needs this.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
