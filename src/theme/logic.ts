export type ThemeMode = 'light' | 'dark' | 'system';

export type ResolvedTheme = 'light' | 'dark';

/** 缺省保持门户现有暗色。black 与 remote-docs 的 ?theme=black 同义。 */
export function readTheme(search: string): ThemeMode {
	const q = new URLSearchParams(search).get('theme');
	if (q === 'light' || q === 'dark' || q === 'system') return q;
	if (q === 'black') return 'dark';
	return 'dark';
}

export function resolveDark(mode: ThemeMode, systemDark: boolean): boolean {
	if (mode === 'system') return systemDark;
	return mode === 'dark';
}

export function resolvedTheme(mode: ThemeMode, systemDark: boolean): ResolvedTheme {
	return resolveDark(mode, systemDark) ? 'dark' : 'light';
}
