export function getNormalizedBase(): string {
	const raw = import.meta.env.BASE_URL || '/';
	if (raw === '/') return '';
	return raw.endsWith('/') ? raw.slice(0, -1) : raw;
}

export function withBase(path: string): string {
	const base = getNormalizedBase();
	const normalized = path.startsWith('/') ? path : `/${path}`;
	if (!base) return normalized;
	return `${base}${normalized}`;
}

export function getSiteBase(site?: URL, fallbackOrigin = 'https://ximosa.github.io'): string {
	const origin = (site?.toString() || fallbackOrigin).replace(/\/$/, '');
	const base = getNormalizedBase();
	return `${origin}${base}`;
}
