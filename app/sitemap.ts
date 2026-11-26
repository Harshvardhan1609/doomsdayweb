import type { MetadataRoute } from 'next';
import { ZONE_LIST } from '@/lib/config/zones';
import { SEED_EVENTS } from '@/lib/domain/seed-catalogue';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const staticPaths = [
    '/',
    '/events',
    '/schedule',
    '/passes',
    '/register',
    '/institutions',
    '/doom-army',
    '/marketplace',
    '/sponsors',
    '/about',
    '/faq',
    '/contact',
    '/accessibility',
    '/rules',
    '/privacy',
    '/terms',
    '/refunds',
  ];

  const eventPaths = SEED_EVENTS.map((e) => `/events/${e.id}`);
  const worldPaths = ZONE_LIST.map((z) => `/worlds/${z.id}`);
  const rulePaths = ['/rules/rules', '/rules/privacy', '/rules/terms', '/rules/refunds'];

  return [...staticPaths, ...eventPaths, ...worldPaths, ...rulePaths].map((route) => ({
    url: `${baseUrl}${route}`,
    changeFrequency: 'weekly',
    priority: route === '/' ? 1 : 0.7,
  }));
}
