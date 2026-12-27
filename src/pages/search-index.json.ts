import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { withBase } from '../lib/url';

export const GET: APIRoute = async () => {
	const entries = await getCollection('docs');

	const items = entries
		.filter((entry) => entry.id.replace(/\.(md|mdx)$/, '') !== '404')
		.map((entry) => {
			const data = entry.data as {
				title: string;
				description?: string;
				module?: string;
				moduleNumber?: number;
				moduleCode?: string;
				modulePosition?: number;
				order?: number;
				level?: string;
				duration?: string;
				kind?: string;
			};
			const cleanSlug = entry.id.replace(/\.(md|mdx)$/, '');
			const href =
				cleanSlug === 'index' || cleanSlug === '' ? withBase('/') : withBase(`/${cleanSlug}/`);
			const moduleCode = data.moduleCode
				? data.moduleCode
				: data.moduleNumber
					? String(data.moduleNumber).padStart(2, '0')
					: null;
			return {
				title: data.title,
				description: data.description || '',
				href,
				module: moduleCode
					? `Módulo ${moduleCode} · ${data.module}`
					: data.module || 'Curso Cloudflare Workers',
				moduleNumber: data.modulePosition ?? data.moduleNumber ?? 0,
				order: data.order ?? 0,
				level: data.level || '',
				duration: data.duration || '',
				kind: data.kind || 'leccion',
			};
		})
		.sort((a, b) => a.moduleNumber - b.moduleNumber || a.order - b.order);

	return new Response(JSON.stringify(items), {
		headers: {
			'Content-Type': 'application/json; charset=utf-8',
			'Cache-Control': 'public, max-age=600',
		},
	});
};
