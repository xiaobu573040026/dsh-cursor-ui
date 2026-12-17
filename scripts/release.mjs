#!/usr/bin/env node
// scripts/release.mjs -- 幂等发版：门禁 -> 附件 -> tag -> release。已存在就跳过，可安全重跑。
// 用法: node scripts/release.mjs [--skip-gates]
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PKG = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKIP_GATES = process.argv.includes("--skip-gates");
// shell 只对 npm 开（它是 .cmd 包装）；node 的绝对路径含空格，走 shell 会被断词。
const run = (cmd, a) => spawnSync(cmd, a, {
  cwd: PKG,
  encoding: "utf8",
  shell: false,
});
const need = (r, what) => {
  if (r.status !== 0) {
    console.error("FAIL  " + what);
    console.error(String(r.stdout || '') + String(r.stderr || ''));
    process.exit(1);
  }
  return String(r.stdout || '').trim();
};

const pkg = JSON.parse(readFileSync(join(PKG, "package.json"), "utf8"));
const VER = pkg.version;
const TAG = "v" + VER;
console.log("版本 " + VER + " / tag " + TAG);

// 1) 门禁：先门禁后发布（模板第九节）
if (!SKIP_GATES) {
  const g = run(process.execPath, [join(PKG, "verification", "verify-all.mjs")]);
  console.log(String(g.stdout || '').split("\n").filter(l => /TOTAL=|RESULT:|^FAIL/.test(l)).join("\n"));
  if (g.status !== 0) { console.error("FAIL  门禁未过，拒绝发版"); process.exit(1); }
}

// 2) 附件：npm pack 优先，失败退回 zip 产物
const dist = join(PKG, ".release-dist");
mkdirSync(dist, { recursive: true });
let artifact = '';
const packed = run(process.platform === "win32" ? "npm.cmd" : "npm", ["pack", "--pack-destination", dist]);
const hit = /([\w@/.-]+\.tgz)/.exec(String(packed.stdout || ''));
if (packed.status === 0 && hit) artifact = join(dist, hit[1].trim());
if (!artifact || !existsSync(artifact)) {
  need(run(process.execPath, [join(PKG, "build", "pack-release.mjs")]), "zip 打包");
  const up = resolve(PKG, "..");
  for (const cand of [join(up, "dsh-cursor-ui-" + VER + ".zip"), join(up, "dsh-xiaobu-style-" + VER + ".zip")]) {
    if (existsSync(cand)) { artifact = cand; break; }
  }
}
if (!artifact) { console.error("FAIL  找不到发布附件"); process.exit(1); }
console.log("附件 " + artifact);

// 3) tag：存在即跳过
if (run("git", ["ls-remote", "--tags", "origin", "refs/tags/" + TAG]).status === 0 && String(run("git", ["ls-remote", "--tags", "origin", "refs/tags/" + TAG]).stdout || "").trim()) {
  console.log("SKIP  远程已有 tag " + TAG);
} else {
  if (run("git", ["rev-parse", "-q", "--verify", "refs/tags/" + TAG]).status !== 0) { need(run("git", ["tag", "-a", TAG, "-m", "release " + TAG]), "打 tag"); }
  need(run("git", ["push", "origin", TAG]), "推 tag");
  console.log("OK    tag " + TAG);
}

// 4) release + 附件：存在即复用
const cl = readFileSync(join(PKG, "CHANGELOG.md"), "utf8");
const s = cl.indexOf("\n## " + VER);
const e = cl.indexOf("\n## ", s + 1);
const notes = s >= 0 ? cl.slice(s + 1, e < 0 ? cl.length : e) : "release " + TAG;
const notesFile = join(dist, "notes.md");
writeFileSync(notesFile, notes);
if (run("gh", ["release", "view", TAG]).status === 0) {
  console.log("SKIP  release 已存在");
} else {
  need(run("gh", ["release", "create", TAG, "--title", TAG, "--notes-file", notesFile]), "建 release");
  console.log("OK    release " + TAG);
}
const base = artifact.replace(/[\\/]+$/, '').split(/[\\/]+/).pop();
const atts = run("gh", ["release", "view", TAG, "--json", "assets", "--jq", ".assets[].name"]);
if (String(atts.stdout || '').includes(base)) console.log("SKIP  附件已挂");
else { need(run("gh", ["release", "upload", TAG, artifact]), "挂附件"); console.log("OK    附件 " + base); }

console.log("RESULT: PASS — tag / release / 附件 三件套齐备");
