export type Locale = 'zh-CN' | 'en-US';

/** 只认 zh-CN / en-US，其它值回落到中文。 */
export function readLocale(search: string): Locale {
	const q = new URLSearchParams(search).get('lang');
	return q === 'en-US' || q === 'zh-CN' ? q : 'zh-CN';
}

/** 与 remote-docs 独立站一致：英文用 en，中文用 zh-CN。 */
export function htmlLang(locale: Locale): 'en' | 'zh-CN' {
	return locale === 'en-US' ? 'en' : 'zh-CN';
}

export function fill(template: string, params?: Record<string, string>): string {
	if (!params) return template;
	let text = template;
	for (const [k, v] of Object.entries(params)) {
		text = text.replace(`{${k}}`, v);
	}
	return text;
}
