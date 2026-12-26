import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/siteConfig";
import { getServicePages } from "@/lib/servicePages";
import { getBlogPosts } from "@/lib/blogPosts";
import { CHRISTMAS_UPDATED } from "@/lib/christmas";
import { getEventPages, isEventIndexable, isUpcoming } from "@/lib/events";
import { isIndexable, isIndexableByStatus } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [servicePages, blogPosts, eventPages] = await Promise.all([getServicePages(), getBlogPosts(), getEventPages()]);
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${siteConfig.url}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${siteConfig.url}/aboutus/`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteConfig.url}/contact-us/`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteConfig.url}/northern-beaches-wheelchair-taxi/`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteConfig.url}/christmas-wheelchair-taxi-sydney/`, lastModified: CHRISTMAS_UPDATED, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteConfig.url}/blog/`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${siteConfig.url}/privacy-policy/`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteConfig.url}/cookie-policy/`, changeFrequency: "yearly", priority: 0.3 },
  ];

  const services: MetadataRoute.Sitemap = servicePages
    .filter(isIndexable)
    .map((page) => ({
      url: `${siteConfig.url}/${page.slug}/`,
      changeFrequency: "monthly",
      priority: 0.8,
    }));

  const posts: MetadataRoute.Sitemap = blogPosts
    .filter(isIndexableByStatus)
    .map((post) => ({
      url: `${siteConfig.url}/${post.slug}/`,
      lastModified: new Date(post.date),
      changeFrequency: "monthly",
      priority: 0.5,
    }));

  const events: MetadataRoute.Sitemap = [
    ...(eventPages.some((e) => isUpcoming(e)) ? [{ url: `${siteConfig.url}/events/`, changeFrequency: "weekly" as const, priority: 0.7 }] : []),
    ...eventPages.filter((e) => isEventIndexable(e)).map((e) => ({
      url: `${siteConfig.url}/events/${e.slug}/`,
      ...(e.updatedAt ? { lastModified: new Date(e.updatedAt) } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];

  return [...staticPages, ...services, ...posts, ...events];
}
