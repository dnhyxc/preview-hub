import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
	type ReactNode,
} from 'react';
import { readTheme, resolvedTheme, type ResolvedTheme, type ThemeMode } from './logic';

export type { ResolvedTheme, ThemeMode };

type ThemeContextValue = {
	mode: ThemeMode;
	resolved: ResolvedTheme;
	setMode: (next: ThemeMode) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function systemPrefersDark(): boolean {
	return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function applyResolvedTheme(resolved: ResolvedTheme) {
	const root = document.documentElement;
	root.classList.toggle('light', resolved === 'light');
	root.dataset.theme = resolved;
	root.style.colorScheme = resolved;
}

function readInitialMode(): ThemeMode {
	if (typeof window === 'undefined') return 'dark';
	return readTheme(window.location.search);
}

/** 挂载前同步 ?theme=，避免首帧用错明暗。 */
export function applyThemeFromSearch(): void {
	if (typeof window === 'undefined') return;
	const mode = readTheme(window.location.search);
	applyResolvedTheme(resolvedTheme(mode, systemPrefersDark()));
}

export function ThemeProvider({ children }: { children: ReactNode }) {
	const [mode, setModeState] = useState<ThemeMode>(readInitialMode);
	const [systemDark, setSystemDark] = useState(() =>
		typeof window === 'undefined' ? true : systemPrefersDark(),
	);

	const setMode = useCallback((next: ThemeMode) => {
		setModeState(next);
		if (typeof window === 'undefined') return;
		const url = new URL(window.location.href);
		url.searchParams.set('theme', next);
		window.history.replaceState(null, '', url.toString());
	}, []);

	useEffect(() => {
		const mq = window.matchMedia('(prefers-color-scheme: dark)');
		const onChange = () => setSystemDark(mq.matches);
		onChange();
		mq.addEventListener('change', onChange);
		return () => mq.removeEventListener('change', onChange);
	}, []);

	const resolved = resolvedTheme(mode, systemDark);

	useEffect(() => {
		applyResolvedTheme(resolved);
	}, [resolved]);

	const value = useMemo(
		() => ({ mode, resolved, setMode }),
		[mode, resolved, setMode],
	);

	return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
	const ctx = useContext(ThemeContext);
	if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
	return ctx;
}
