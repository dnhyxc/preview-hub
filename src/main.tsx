import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { applyLangFromSearch, I18nProvider } from '@/i18n';
import { applyThemeFromSearch, ThemeProvider } from '@/theme';
import { Home } from '@/views/home';
import './styles.css';

applyLangFromSearch();
applyThemeFromSearch();

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<I18nProvider>
			<ThemeProvider>
				<Home />
			</ThemeProvider>
		</I18nProvider>
	</StrictMode>,
);
