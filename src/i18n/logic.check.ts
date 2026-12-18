import assert from 'node:assert/strict';
import { hrefOf, itemTitle } from '../catalog.ts';
import { readTheme, resolveDark } from '../theme/logic.ts';
import { fill, htmlLang, readLocale } from './logic.ts';

assert.equal(readLocale('?lang=en-US'), 'en-US');
assert.equal(readLocale('?lang=zh-CN'), 'zh-CN');
assert.equal(readLocale('?lang=fr'), 'zh-CN');
assert.equal(readLocale(''), 'zh-CN');
assert.equal(htmlLang('en-US'), 'en');
assert.equal(htmlLang('zh-CN'), 'zh-CN');
assert.equal(fill('{online} / {total} 在线', { online: '1', total: '3' }), '1 / 3 在线');

assert.equal(itemTitle({ id: 'bare', title: {} }, 'en-US'), 'bare');
assert.equal(
	itemTitle({ id: 'x', title: { 'zh-CN': '笔记', 'en-US': 'Notes' } }, 'en-US'),
	'Notes',
);
assert.equal(itemTitle({ id: 'x', title: { 'zh-CN': '笔记' } }, 'en-US'), '笔记');

assert.equal(
	hrefOf(
		{ origin: 'http://127.0.0.1:9008/', path: 'notes' },
		{ lang: 'en-US', theme: 'dark' },
	),
	'http://127.0.0.1:9008/notes?lang=en-US&theme=dark',
);
assert.equal(readTheme(''), 'dark');
assert.equal(readTheme('?theme=light'), 'light');
assert.equal(readTheme('?theme=system'), 'system');
assert.equal(readTheme('?theme=black'), 'dark');
assert.equal(readTheme('?theme=nope'), 'dark');
assert.equal(resolveDark('system', true), true);
assert.equal(resolveDark('system', false), false);
assert.equal(resolveDark('light', true), false);
assert.equal(resolveDark('dark', false), true);
assert.equal(
	hrefOf({ origin: 'http://127.0.0.1:9008', path: '/notes' }),
	'http://127.0.0.1:9008/notes',
);

console.log('i18n ok');
