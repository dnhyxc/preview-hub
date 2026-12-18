import {
	ArrowUpRight,
	BookOpen,
	Circle,
	FlaskConical,
	Languages,
	type LucideIcon,
	Monitor,
	Moon,
	Puzzle,
	Sun,
} from 'lucide-react';
import { DynamicIcon } from 'lucide-react/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
	type CatalogItem,
	type PreviewKind,
	hrefOf,
	isProdOrigin,
	itemTitle,
} from '@/catalog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cardIcon } from '@/icons';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import { useTheme, type ThemeMode } from '@/theme';
import { loadMockPaths, loadRegistry, registryMode, toItems } from '@/registry';
import { Icon } from '@/components/design/Svg/icon';

const GROUPS: PreviewKind[] = ['plugin', 'docs', 'lab'];

const KIND_ICON: Record<PreviewKind, LucideIcon> = {
	plugin: Puzzle,
	docs: BookOpen,
	lab: FlaskConical,
};

const KIND_KEY = {
	plugin: 'kind.plugin',
	docs: 'kind.docs',
	lab: 'kind.lab',
} as const;

const mode = registryMode();

export function Home() {
	const { t } = useI18n();
	const [items, setItems] = useState<CatalogItem[]>([]);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);
	const [up, setUp] = useState<Record<string, boolean>>({});
	const [filter, setFilter] = useState<PreviewKind | 'all'>('all');
	const lastOk = useRef<CatalogItem[] | null>(null);

	useEffect(() => {
		let cancel = false;
		setError(null);
		setLoading(true);
		setItems(lastOk.current ?? []);
		(async () => {
			try {
				const plugins = await loadRegistry(mode);
				const mock = mode === 'dev' ? await loadMockPaths() : new Set<string>();
				const next = toItems(plugins, mode, mock);
				if (cancel) return;
				lastOk.current = next;
				setItems(next);
				setError(null);
			} catch (e) {
				if (cancel) return;
				setError(e instanceof Error ? e.message : String(e));
				setItems(lastOk.current ?? []);
			} finally {
				if (!cancel) setLoading(false);
			}
		})();
		return () => {
			cancel = true;
		};
	}, []);

	useEffect(() => {
		const origins = [...new Set(items.map((item) => item.origin))];
		let cancel = false;
		setUp({});
		for (const origin of origins) {
			// favicon 在 Vite 的忽略列表里。请求 / 会扫入口并重跑依赖预构建。
			fetch(`${origin.replace(/\/$/, '')}/favicon.ico`, { mode: 'no-cors' })
				.then(() => {
					if (!cancel) setUp((prev) => ({ ...prev, [origin]: true }));
				})
				.catch(() => {
					if (!cancel) setUp((prev) => ({ ...prev, [origin]: false }));
				});
		}
		return () => {
			cancel = true;
		};
	}, [items]);

	const onlineCount = useMemo(
		() => items.filter((item) => up[item.origin] === true).length,
		[items, up],
	);
	const probing = useMemo(
		() => items.some((item) => up[item.origin] === undefined),
		[items, up],
	);
	const visibleKinds = filter === 'all' ? GROUPS : [filter];

	const status = error
		? formatError(error, t)
		: loading && items.length === 0
			? t('status.loading')
			: probing
				? t('status.probing')
				: t('status.online', {
						online: String(onlineCount),
						total: String(items.length),
					});

	return (
		<div className="hub-shell relative flex h-full min-h-0 w-full flex-col font-sans">
			<header className="z-10 flex w-full max-w-5xl items-center justify-between self-center px-7 pt-[22px] mb-2">
				<div className="flex items-center gap-2.5 font-semibold tracking-tight">
					<span className="grid size-9 place-items-center rounded-lg bg-teal-500/40 text-teal-950">
						<Icon className='size-7'/>
					</span>
					<span className="text-xl font-medium">{t('header.brand')}</span>
				</div>
				<div className="flex min-w-0 items-center gap-3.5">
					<p
						className={cn(
							'flex items-center gap-2 font-mono text-xs text-(--hub-muted)',
							error && 'text-amber-400',
						)}
					>
						{error ? null : (
							<Circle
								className={cn(
									'size-1.5 fill-teal-400 text-teal-400',
									(probing || loading) && 'animate-pulse',
								)}
								aria-hidden
							/>
						)}
						{status}
					</p>
					<ThemeSwitch />
					<LanguageToggle />
				</div>
			</header>

			<ScrollArea className="z-10 min-h-0 flex-1">
				<main className="mx-auto w-full max-w-5xl px-7 pt-14 pb-20">
					<p className="font-mono text-xs tracking-[0.18em] text-(--hub-kicker) uppercase">
						micro-apps
					</p>
					<h1 className="mt-2.5 text-4xl leading-[0.95] font-semibold tracking-[-0.045em]">
						{t('hero.title')}
					</h1>
					<p className="mt-4 max-w-5xl text-base leading-relaxed text-(--hub-muted)">
						{t('hero.intro')}
					</p>

					<div className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label={t('filter.aria')}>
						<Filter
							active={filter === 'all'}
							label={t('filter.all')}
							count={items.length}
							onClick={() => setFilter('all')}
						/>
						{GROUPS.map((kind) => (
							<Filter
								key={kind}
								active={filter === kind}
								label={t(KIND_KEY[kind])}
								count={items.filter((item) => item.kind === kind).length}
								onClick={() => setFilter(kind)}
							/>
						))}
					</div>

					{visibleKinds.map((kind) => {
						const group = items.filter((item) => item.kind === kind);
						if (group.length === 0) return null;
						const Icon = KIND_ICON[kind];
						return (
							<section key={kind}>
								<div className="mt-9 mb-3.5 flex items-center gap-2.5">
									<Icon className="size-3.5 text-(--hub-muted)" aria-hidden />
									<h2 className="text-[13px] font-medium tracking-[0.14em] text-(--hub-muted) uppercase">
										{t(KIND_KEY[kind])}
									</h2>
									<span className="font-mono text-xs text-(--hub-faint)">
										{group.length}
									</span>
								</div>
								<ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 xl:grid-cols-3">
									{group.map((item, index) => (
										<li
											key={item.id}
											className="h-full animate-[rise_0.45s_ease_both] motion-reduce:animate-none"
											style={{ animationDelay: `${index * 40}ms` }}
										>
											<Card item={item} online={up[item.origin] !== false} />
										</li>
									))}
								</ul>
							</section>
						);
					})}
				</main>
			</ScrollArea>
		</div>
	);
}

const THEME_OPTIONS: { mode: ThemeMode; icon: LucideIcon; key: 'theme.light' | 'theme.dark' | 'theme.system' }[] = [
	{ mode: 'light', icon: Sun, key: 'theme.light' },
	{ mode: 'dark', icon: Moon, key: 'theme.dark' },
	{ mode: 'system', icon: Monitor, key: 'theme.system' },
];

function ThemeSwitch() {
	const { t } = useI18n();
	const { mode, setMode } = useTheme();
	return (
		<div
			role="group"
			aria-label={t('theme.label')}
			className="flex items-center rounded-full border border-(--hub-line) p-0.5"
		>
			{THEME_OPTIONS.map(({ mode: id, icon: Glyph, key }) => (
				<button
					key={id}
					type="button"
					aria-pressed={mode === id}
					title={t(key)}
					aria-label={t(key)}
					className={cn(
						'grid size-7 cursor-pointer place-items-center rounded-full',
						mode === id
							? 'bg-(--hub-chip) text-(--hub-chip-fg)'
							: 'text-(--hub-muted) hover:text-(--hub-fg)',
					)}
					onClick={() => setMode(id)}
				>
					<Glyph className="size-3.5" strokeWidth={2} aria-hidden />
				</button>
			))}
		</div>
	);
}

function LanguageToggle() {
	const { t, locale, setLocale } = useI18n();
	const onToggle = useCallback(() => {
		setLocale(locale === 'en-US' ? 'zh-CN' : 'en-US');
	}, [locale, setLocale]);
	return (
		<button
			type="button"
			className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-(--hub-muted) hover:bg-(--hub-hover) hover:text-(--hub-fg)"
			title={t('header.toggleLanguage')}
			aria-label={t('header.toggleLanguage')}
			onClick={onToggle}
		>
			<Languages className="size-4" strokeWidth={2} aria-hidden />
		</button>
	);
}

function formatError(error: string, t: ReturnType<typeof useI18n>['t']) {
	if (error.startsWith('http:')) {
		return t('status.registryHttp', { status: error.slice('http:'.length) });
	}
	if (error === 'shape') return t('status.registryShape');
	return error;
}

function Filter({
	active,
	label,
	count,
	onClick,
}: {
	active: boolean;
	label: string;
	count: number;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			role="tab"
			aria-selected={active}
			className={cn(
				'inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-[7px] font-sans text-sm',
				active
					? 'border-transparent bg-(--hub-chip) text-(--hub-chip-fg)'
					: 'border-(--hub-line) bg-transparent text-(--hub-muted)',
			)}
			onClick={onClick}
		>
			{label}
			<span className="font-mono text-[11px]">{count}</span>
		</button>
	);
}

function Card({ item, online }: { item: CatalogItem; online: boolean }) {
	const { t, locale } = useI18n();
	const { resolved } = useTheme();
	const href = hrefOf(item, { lang: locale, theme: resolved });
	const path = new URL(href).pathname;
	const live = item.ready && online;
	const note = item.ready
		? online
			? item.origin
			: isProdOrigin(item.origin)
				? t('card.prodDown')
				: t('card.notStarted', { origin: item.origin })
		: t('card.missingRoute');
	const body = (
		<>
			<span className="flex items-center gap-3">
				<span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-(--hub-icon-bg) text-(--hub-icon-fg)">
					<DynamicIcon
						name={cardIcon(item.icon, item.id, item.kind)}
						className="size-7"
						fallback={() => <span className="size-5" />}
					/>
				</span>
				<strong className="min-w-0 flex-1 truncate text-base font-medium tracking-tight">
					{itemTitle(item, locale)}
				</strong>
				<span
					className={cn(
						'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1 font-mono text-[11px]',
						online
							? 'bg-(--hub-online-bg) text-(--hub-online)'
							: 'bg-(--hub-offline-bg) text-(--hub-offline)',
					)}
				>
					<Circle className="size-1.5 fill-current" aria-hidden />
					{online ? t('card.online') : t('card.offline')}
				</span>
				<span
					className={cn(
						'grid size-7 shrink-0 place-items-center rounded-full bg-(--hub-soft) text-(--hub-soft-fg) transition duration-200',
						live && 'group-hover:bg-teal-400 group-hover:text-teal-950',
					)}
				>
					<ArrowUpRight className="size-3.5" aria-hidden />
				</span>
			</span>
			<code className="mt-3 block truncate rounded-lg bg-(--hub-code-bg) px-2.5 py-1.5 font-mono text-[11px] text-(--hub-code-fg)">
				{path === '/' ? href : path}
			</code>
			<span
				className={cn(
					'mt-3 block truncate border-t border-(--hub-line) pt-3 font-mono text-[11px] leading-relaxed',
					live ? 'text-(--hub-soft-fg)' : 'text-(--hub-offline)',
				)}
			>
				{note}
			</span>
		</>
	);
	const className = cn(
		'group flex h-full flex-col rounded-2xl border border-[var(--hub-card-border)] bg-[var(--hub-card)] p-4 text-inherit shadow-[var(--hub-inset)] transition duration-200 motion-reduce:transition-none',
		live &&
			'hover:-translate-y-0.5 hover:border-[var(--hub-card-hover-border)] hover:bg-[var(--hub-card-hover)]',
		!live && 'opacity-75',
	);
	if (!live) return <span className={className}>{body}</span>;
	return (
		<a className={className} href={href} target="_blank" rel="noreferrer">
			{body}
		</a>
	);
}
