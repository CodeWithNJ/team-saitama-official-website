import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

// The static export needs this.
export const dynamic = "force-static";

// No `lastModified`: there is no true date to give.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: siteUrl }];
}
