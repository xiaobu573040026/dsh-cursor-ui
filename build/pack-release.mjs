/**
 * 打发布 zip（7.6.0 起）：按目录清单动态收集，不再用上一版 zip 的条目名当白名单。
 *
 * 反例（6.9.0–7.6.0）：每次打包都从旧 zip 复制条目名，7.0.0 新增的
 * lib/client/48-panel-tabs.js、verification/verify-jump-dom.mjs 等从未进包，
 * 100 条的 zip 从 6.9.0 冻结到 7.6.0。这里改为扫描目录 + 打后自检完整性。
 *
 * 用法：node build/pack-release.mjs
 * 输出：../dsh-cursor-ui-<version>.zip（与项目根同级的 work 目录）
 */
import { readdirSync, readFileSync, mkdirSync, cpSync, rmSync, existsSync } from 'node:fs';
import { join, dirname, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';

// pwsh 不在普通 Node 子进程的 PATH 里（工具层 pwsh 是外壳自带）；用绝对路径的系统 PowerShell。
const PS = [
  join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
  'pwsh',
].find(p => p === 'pwsh' || existsSync(p)) || 'powershell.exe';
const PKG = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const version = JSON.parse(readFileSync(join(PKG, 'package.json'), 'utf8')).version;
const OUT = resolve(PKG, '..', 'dsh-cursor-ui-' + version + '.zip');
const PREFIX = 'dsh-cursor-ui';
const DIRS = ['assets', 'build', 'lib', 'research', 'verification'];
const ROOT_FILES = ['ABOUT.md', 'CHANGELOG.md', 'DELIVERY.md', 'DESIGN-SYSTEM.md', 'README.md', 'cordis.patch.yml', 'package.json'];

function walk(dir, base = dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, base, out);
    else out.push(relative(base, p).split(sep).join('/'));
  }
  return out;
}

// 1) 期望条目 = 根白名单 + 各目录全部文件（新文件自动纳入）
const expected = [...ROOT_FILES];
for (const d of DIRS) for (const rel of walk(join(PKG, d))) expected.push(d + '/' + rel);

// 2) 暂存区
const stage = join(tmpdir(), 'dcui-pack-' + process.pid + '-' + Date.now());
const root = join(stage, PREFIX);
mkdirSync(root, { recursive: true });
for (const f of ROOT_FILES) cpSync(join(PKG, f), join(root, f));
for (const d of DIRS) cpSync(join(PKG, d), join(root, d), { recursive: true });

// 3) 用 .NET ZipFile 写 zip（Node 无内置 zip 写）
const esc = s => s.replace(/'/g, "''");
const psPack = [
  'Add-Type -AssemblyName System.IO.Compression.FileSystem',
  "if (Test-Path -LiteralPath '" + esc(OUT) + "') { Remove-Item -LiteralPath '" + esc(OUT) + "' -Force }",
  "[System.IO.Compression.ZipFile]::CreateFromDirectory('" + esc(stage) + "', '" + esc(OUT) + "')",
].join('; ');
execFileSync(PS, ['-NoProfile', '-NonInteractive', '-Command', psPack], { stdio: 'inherit' });
rmSync(stage, { recursive: true, force: true });

// 4) 打后自检：条目集合必须与 expected 完全一致（防漏件）
const psList = [
  'Add-Type -AssemblyName System.IO.Compression.FileSystem',
  "$z=[System.IO.Compression.ZipFile]::OpenRead('" + esc(OUT) + "')",
  '$z.Entries | ForEach-Object { $_.FullName }',
  '$z.Dispose()',
].join('; ');
const names = execFileSync(PS, ['-NoProfile', '-NonInteractive', '-Command', psList], { encoding: 'utf8' })
  .split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(s => s.replace(/\\/g, '/'));
const got = new Set(names);
const missing = expected.filter(e => !got.has(PREFIX + '/' + e));
const extra = names.filter(n => !expected.some(e => PREFIX + '/' + e === n));

console.log('packed  ' + OUT);
console.log('version ' + version);
console.log('entries ' + names.length + ' (expected ' + expected.length + ')');
console.log('missing ' + missing.length + (missing.length ? ': ' + missing.join(', ') : ''));
console.log('extra   ' + extra.length + (extra.length ? ': ' + extra.join(', ') : ''));
if (missing.length || extra.length) process.exit(1);
console.log('RESULT: PASS — zip 条目与源码目录一一对应');
