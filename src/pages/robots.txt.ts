import type { APIRoute } from 'astro';
import { getSiteBase } from '../lib/url';

export const GET: APIRoute = async ({ site }) => {
	const base = getSiteBase(site);
	const body = `User-agent: *
Allow: /

Sitemap: ${base}/sitemap.xml
`;

	return new Response(body, {
		headers: {
			'Content-Type': 'text/plain; charset=utf-8',
			'Cache-Control': 'public, max-age=86400',
		},
	});
};
