export type PreviewKind = 'plugin' | 'docs' | 'lab';

export type LocaleTitle = { 'zh-CN'?: string; 'en-US'?: string };

export type CatalogItem = {
	id: string;
	kind: PreviewKind;
	title: LocaleTitle;
	origin: string;
	path: string;
	ready: boolean;
	icon?: string;
};

export function itemTitle(
	item: Pick<CatalogItem, 'id' | 'title'>,
	locale: 'zh-CN' | 'en-US',
): string {
	return item.title[locale] || item.title['zh-CN'] || item.title['en-US'] || item.id;
}

export function hrefOf(
	item: Pick<CatalogItem, 'origin' | 'path'>,
	query?: { lang?: 'zh-CN' | 'en-US'; theme?: 'light' | 'dark' },
): string {
	const origin = item.origin.replace(/\/$/, '');
	const path = item.path.startsWith('/') ? item.path : `/${item.path}`;
	const href = `${origin}${path}`;
	if (!query?.lang && !query?.theme) return href;
	const url = new URL(href);
	if (query.lang) url.searchParams.set('lang', query.lang);
	if (query.theme) url.searchParams.set('theme', query.theme);
	return url.toString();
}

/** 线上域名单独提示；其余（含非法 origin）都算未启动。 */
export function isProdOrigin(origin: string): boolean {
	try {
		return new URL(origin).hostname === 'dnhyxc.cn';
	} catch {
		return false;
	}
}
