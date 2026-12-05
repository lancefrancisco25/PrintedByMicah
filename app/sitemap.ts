import type { MetadataRoute } from 'next';
import { createPublicClient } from '@/lib/queries';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || 'https://printedbymicah.vercel.app'
  ).replace(/\/$/, '');

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/catalogues`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/about`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/contact`, changeFrequency: 'monthly', priority: 0.6 },
  ];

  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('catalogues')
      .select('catalogue_code')
      .eq('is_active', true)
      .order('catalogue_id', { ascending: true });

    const catalogueRoutes: MetadataRoute.Sitemap = (data ?? []).map((cat) => ({
      url: `${baseUrl}/catalogues/${cat.catalogue_code}`,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

    return [...staticRoutes, ...catalogueRoutes];
  } catch {
    return staticRoutes;
  }
}
