import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const hubDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = path.resolve(hubDir, '..');
const registryFile = path.resolve(
	root,
	'../dnhyxc-ai/apps/backend/uploads/remotes/plugins-registry.json',
);

function portOf(dir) {
	const file = path.join(dir, 'vite.config.ts');
	if (!fs.existsSync(file)) return null;
	const hit = fs.readFileSync(file, 'utf8').match(/const port = (\d+)/);
	return hit ? Number(hit[1]) : null;
}

function registryPorts() {
	const data = JSON.parse(fs.readFileSync(registryFile, 'utf8'));
	const ports = new Set();
	for (const row of data.plugins ?? []) {
		if (!row.entry) continue;
		const url = new URL(row.entry);
		if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') continue;
		if (url.port) ports.add(Number(url.port));
	}
	return ports;
}

function apps() {
	const wanted = registryPorts();
	const found = [];
	for (const name of fs.readdirSync(root)) {
		if (name === 'preview-hub' || name.startsWith('.')) continue;
		const dir = path.join(root, name);
		if (!fs.statSync(dir).isDirectory()) continue;
		const port = portOf(dir);
		if (port && wanted.has(port)) found.push({ name, dir, port });
	}
	found.push({ name: 'preview-hub', dir: hubDir, port: portOf(hubDir) });
	found.sort((a, b) => a.port - b.port);
	const missing = [...wanted].filter((port) => !found.some((app) => app.port === port));
	return { found, missing };
}

function listening(port) {
	return new Promise((resolve) => {
		const socket = net.connect({ port, host: '127.0.0.1' });
		const done = (up) => {
			socket.removeAllListeners();
			socket.destroy();
			resolve(up);
		};
		socket.once('connect', () => done(true));
		socket.once('error', () => done(false));
	});
}

function writeLine(dest, label, line) {
	dest.write(`\x1b[0m${label} ${line}\n`);
}

function pipe(stream, label, dest) {
	let buf = '';
	stream.setEncoding('utf8');
	stream.on('data', (chunk) => {
		buf += chunk;
		const lines = buf.split(/\r?\n/);
		buf = lines.pop() ?? '';
		for (const line of lines) writeLine(dest, label, line);
	});
}

const { found, missing } = apps();

if (process.argv.includes('--check')) {
	for (const app of found) {
		const vite = path.join(app.dir, 'node_modules/.bin/vite');
		if (!fs.existsSync(vite)) {
			console.error(`缺少 ${vite}`);
			process.exit(1);
		}
		console.log(`${app.port}\t${app.name}`);
	}
	if (missing.length) {
		console.error(`注册表端口没有对应项目: ${missing.join(', ')}`);
		process.exit(1);
	}
	process.exit(0);
}

if (missing.length) {
	console.error(`注册表端口没有对应项目: ${missing.join(', ')}`);
}

const kids = [];
let stopping = false;

function stop() {
	if (stopping) return;
	stopping = true;
	for (const child of kids) {
		if (!child.killed) child.kill('SIGINT');
	}
}

process.on('SIGINT', () => {
	stop();
	setTimeout(() => process.exit(0), 2000).unref();
});
process.on('SIGTERM', stop);

const width = Math.max(...found.map((app) => app.name.length));

for (const app of found) {
	const label = `[${app.name.padEnd(width)}]`;
	if (await listening(app.port)) {
		console.log(`${label} ${app.port} 已在监听，跳过`);
		continue;
	}
	const vite = path.join(app.dir, 'node_modules/.bin/vite');
	if (!fs.existsSync(vite)) {
		console.error(`${label} 未安装依赖，跳过`);
		continue;
	}
	const child = spawn(vite, [], {
		cwd: app.dir,
		stdio: ['ignore', 'pipe', 'pipe'],
		env: { ...process.env, FORCE_COLOR: process.env.FORCE_COLOR ?? '1' },
	});
	kids.push(child);
	pipe(child.stdout, label, process.stdout);
	pipe(child.stderr, label, process.stderr);
	child.on('exit', (code, signal) => {
		if (stopping) return;
		console.error(`${label} 退出 ${signal ?? code}`);
	});
}

if (kids.length === 0) {
	console.log('注册表里的开发服都已在运行');
}
