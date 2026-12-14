import type { MetadataRoute } from "next";
import { API_CONFIG } from "@/lib/config";
import { buildRobots, resolveSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return buildRobots(resolveSiteUrl(API_CONFIG.clientUrl));
}
