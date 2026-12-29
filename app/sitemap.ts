import type { MetadataRoute } from 'next';
import { INITIAL_RECORDS } from '@/lib/mock-data';

const BASE_URL = process.env.APP_URL || 'https://obrc-repository.org';

/**
 * Public sitemap for OBRC repository.
 * Explicitly excludes all staff/admin routes (/staff/*, /admin/*) and private submission views.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticPaths: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
  }> = [
    { path: '/', changeFrequency: 'daily', priority: 1.0 },
    { path: '/search', changeFrequency: 'daily', priority: 0.9 },
    { path: '/records', changeFrequency: 'daily', priority: 0.9 },
    { path: '/manuscripts', changeFrequency: 'daily', priority: 0.8 },
    { path: '/journal-publications', changeFrequency: 'daily', priority: 0.8 },
    { path: '/register-protocol', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/submit-manuscript', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/membership', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/membership/apply', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/ambassadors', changeFrequency: 'weekly', priority: 0.7 },
    { path: '/ambassadors/apply', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/advisors', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/about', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/scope', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/editorial-board', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/peer-review', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/ethics', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/licence', changeFrequency: 'yearly', priority: 0.5 },
    { path: '/corrections', changeFrequency: 'monthly', priority: 0.5 },
    { path: '/privacy', changeFrequency: 'yearly', priority: 0.5 },
    { path: '/accessibility', changeFrequency: 'yearly', priority: 0.5 },
    { path: '/contact', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/login', changeFrequency: 'yearly', priority: 0.4 },
    { path: '/signup', changeFrequency: 'yearly', priority: 0.4 },
  ];

  const staticEntries: MetadataRoute.Sitemap = staticPaths.map((item) => ({
    url: `${BASE_URL}${item.path}`,
    lastModified: now,
    changeFrequency: item.changeFrequency,
    priority: item.priority,
  }));

  const publicRecordEntries: MetadataRoute.Sitemap = INITIAL_RECORDS.filter(
    (record) => record.status === 'published'
  ).map((record) => ({
    url: `${BASE_URL}/records/${encodeURIComponent(record.obrcId)}`,
    lastModified: new Date(record.publishedAt || record.depositedAt),
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [...staticEntries, ...publicRecordEntries];
}
