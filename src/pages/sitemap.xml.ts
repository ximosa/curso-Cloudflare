import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getSiteBase } from '../lib/url';

export const GET: APIRoute = async ({ site }) => {
	const base = getSiteBase(site);
	const entries = await getCollection('docs');

	const urls = entries
		.filter((entry) => entry.id.replace(/\.(md|mdx)$/, '') !== '404')
		.map((entry) => {
			const cleanSlug = entry.id.replace(/\.(md|mdx)$/, '');
			if (cleanSlug === 'index' || cleanSlug === '') {
				return { loc: `${base}/`, priority: '1.0' };
			}
			if (cleanSlug === 'temario') {
				return { loc: `${base}/temario/`, priority: '0.9' };
			}
			return { loc: `${base}/${cleanSlug}/`, priority: '0.8' };
		})
		.sort((a, b) => a.loc.localeCompare(b.loc));

	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
	.map(
		(u) => `  <url>
    <loc>${u.loc}</loc>
    <changefreq>monthly</changefreq>
    <priority>${u.priority}</priority>
  </url>`
	)
	.join('\n')}
</urlset>`;

	return new Response(xml, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8',
			'Cache-Control': 'public, max-age=3600',
		},
	});
};
