import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

const routes = ["", "/upload", "/jobs", "/results", "/tracker", "/settings", "/auth", "/dashboard"];

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((route) => ({
    url: `${env.appUrl}${route}`,
    lastModified: new Date(),
  }));
}
