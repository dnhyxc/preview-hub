import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
	type ReactNode,
} from 'react';
import { fill, htmlLang, readLocale, type Locale } from './logic';

export type { Locale };

const messages = {
	'zh-CN': {
		'document.title': '预览门户',
		'header.brand': 'dnhyxc-ai 插件预览',
		'header.toggleLanguage': '切换语言',
		'theme.label': '主题',
		'theme.light': '白天',
		'theme.dark': '黑夜',
		'theme.system': '跟随系统',
		'status.loading': '正在读取注册表',
		'status.probing': '正在检测端口',
		'status.online': '{online} / {total} 在线',
		'status.registryHttp': '注册表请求失败 {status}',
		'status.registryShape': '注册表格式不正确',
		'hero.title': '预览门户',
		'hero.intro':
			'本机打开读取本地注册表，线上站点读取线上注册表。卡片打开对应源站。不登录，不加载模块联邦。',
		'filter.aria': '分组',
		'filter.all': '全部',
		'kind.plugin': '插件',
		'kind.docs': '文档',
		'kind.lab': '实验室',
		'card.missingRoute': '插件仓没有这条预览路由',
		'card.online': '在线',
		'card.offline': '离线',
		'card.notStarted': '未启动。{origin}',
		'card.prodDown': '线上未响应',
	},
	'en-US': {
		'document.title': 'Preview hub',
		'header.brand': 'dnhyxc-ai plugin preview',
		'header.toggleLanguage': 'Toggle language',
		'theme.label': 'Theme',
		'theme.light': 'Day',
		'theme.dark': 'Night',
		'theme.system': 'System',
		'status.loading': 'Reading the registry',
		'status.probing': 'Checking ports',
		'status.online': '{online} / {total} online',
		'status.registryHttp': 'Registry request failed {status}',
		'status.registryShape': 'Registry is missing plugins',
		'hero.title': 'Preview hub',
		'hero.intro':
			'Local opens read the local registry; the public site reads the public registry. A card opens that origin. No login, no module federation.',
		'filter.aria': 'Groups',
		'filter.all': 'All',
		'kind.plugin': 'Plugins',
		'kind.docs': 'Docs',
		'kind.lab': 'Labs',
		'card.missingRoute': 'This preview route is not in the plugin repo',
		'card.online': 'Online',
		'card.offline': 'Offline',
		'card.notStarted': 'Not running. {origin}',
		'card.prodDown': 'Production did not respond',
	},
} as const;

type MessageKey = keyof (typeof messages)['zh-CN'];

type I18nContextValue = {
	locale: Locale;
	setLocale: (next: Locale) => void;
	t: (key: MessageKey, params?: Record<string, string>) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

function readInitialLocale(): Locale {
	if (typeof window === 'undefined') return 'zh-CN';
	return readLocale(window.location.search);
}

function applyDocumentLocale(locale: Locale) {
	if (typeof document === 'undefined') return;
	document.documentElement.lang = htmlLang(locale);
	document.title = messages[locale]['document.title'];
}

/** 挂载前同步 ?lang=，避免首帧 html lang 和标题还是中文。 */
export function applyLangFromSearch(): void {
	applyDocumentLocale(readInitialLocale());
}

export function I18nProvider({ children }: { children: ReactNode }) {
	const [locale, setLocaleState] = useState<Locale>(readInitialLocale);

	const setLocale = useCallback((next: Locale) => {
		setLocaleState(next);
		if (typeof window === 'undefined') return;
		const url = new URL(window.location.href);
		url.searchParams.set('lang', next);
		window.history.replaceState(null, '', url.toString());
	}, []);

	const t = useCallback(
		(key: MessageKey, params?: Record<string, string>) => {
			const text = messages[locale][key] ?? messages['zh-CN'][key] ?? key;
			return fill(text, params);
		},
		[locale],
	);

	useEffect(() => {
		applyDocumentLocale(locale);
	}, [locale]);

	const value = useMemo(
		() => ({ locale, setLocale, t }),
		[locale, setLocale, t],
	);

	return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
	const ctx = useContext(I18nContext);
	if (!ctx) throw new Error('useI18n must be used within I18nProvider');
	return ctx;
}
