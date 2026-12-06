#!/usr/bin/env node
// 本地自检：不依赖 Rust/Android SDK，验证资源完整性、词库覆盖、配置一致性、workflow 合法性。
// 用法：node scripts/selfcheck.mjs
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(process.cwd());
const fail = [];
const pass = [];
const ok = (msg) => pass.push(msg);
const bad = (msg) => fail.push(msg);

// 1. 图标齐全
const icons = ['32x32.png', '128x128.png', '128x128@2x.png', 'icon.png', 'icon.ico'];
const missingIcons = icons.filter((n) => !existsSync(join(ROOT, 'src-tauri/icons', n)));
if (missingIcons.length) bad(`缺少图标: ${missingIcons.join(', ')}`);
else ok(`图标齐全 (${icons.length} 个规格)`);

// 2. tauri.conf.json 与 Cargo.toml 版本一致
const conf = JSON.parse(readFileSync(join(ROOT, 'src-tauri/tauri.conf.json'), 'utf8'));
const cargo = readFileSync(join(ROOT, 'src-tauri/Cargo.toml'), 'utf8');
const cargoVer = cargo.match(/^version\s*=\s*"([^"]+)"/m)?.[1];
if (cargoVer !== conf.version) bad(`版本号不一致: tauri.conf.json=${conf.version}, Cargo.toml=${cargoVer}`);
else ok(`版本号一致 (${conf.version})`);
if (!/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*){2,}$/.test(conf.identifier)) bad(`identifier 非合法 Android 包名: ${conf.identifier}`);
else ok(`identifier 合法: ${conf.identifier}`);

// 3. 词库覆盖：从 words.ts 提取所有 keys，检查图片/音频是否存在
const wordsSrc = readFileSync(join(ROOT, 'src/data/words.ts'), 'utf8');
const imageNames = [...wordsSrc.matchAll(/w\([^,]+,[^,]+,[^,]+,\s*'([^']+)'/g)].map((m) => m[1]);
const keyNames = [...wordsSrc.matchAll(/^\s{2}([a-z_]+): w\(/gm)].map((m) => m[1]);
const imgDir = join(ROOT, 'public/assets/images');
const audDir = join(ROOT, 'public/assets/audio');
const actualImages = new Set(readdirSync(imgDir));
const actualAudio = new Set(readdirSync(audDir));
const missingImages = imageNames.filter((n) => !actualImages.has(n));
const missingAudio = keyNames.filter((n) => !actualAudio.has(`${n}.mp3`));
if (missingImages.length) bad(`词库引用图片缺失: ${missingImages.join(', ')}`);
else ok(`词库图片引用完整 (${imageNames.length} 项)`);
if (missingAudio.length) bad(`词库音频缺失: ${missingAudio.join(', ')}`);
else ok(`词库音频引用完整 (${keyNames.length} 项)`);

const fixedAudio = ['prompt-prefix.mp3', 'correct.mp3', 'wrong.mp3'];
const missingFixed = fixedAudio.filter((n) => !actualAudio.has(n));
if (missingFixed.length) bad(`固定语音缺失: ${missingFixed.join(', ')}`);
else ok('提示/答对/答错语音齐全');

// 4. 10 个关卡、100 个单词
const levelCount = (wordsSrc.match(/^\s{4}id: '/gm) || []).length;
if (levelCount !== 10) bad(`关卡数应为 10，实测 ${levelCount}`);
else ok('关卡数 = 10');
const keyCount = (wordsSrc.match(/^\s{4}keys: \[/gm) || []).length;
if (keyCount !== 10) bad(`有 ${keyCount} 个关卡缺少 keys 数组`);
else ok('每个关卡均含 keys 数组');

// 5. workflow 关键配置
const wf = readFileSync(join(ROOT, '.github/workflows/android.yml'), 'utf8');
for (const needle of ['tauri android init', 'tauri android build -- --apk', 'NDK', 'upload-artifact', 'rust-toolchain']) {
  if (!wf.includes(needle)) bad(`workflow 缺少关键步骤: ${needle}`);
}
if (!wf.includes('ANDROID_NDK_VERSION')) bad('workflow 未固定 NDK 版本');
ok('workflow 关键步骤齐全');

// 5b. arm64 单架构构建约束：不能回退成 universal 通用包
if (!wf.includes('--target aarch64')) bad('构建命令未指定 --target aarch64');
if (!/RUST_TARGETS:\s*'aarch64-linux-android'/.test(wf)) bad('Rust target 未限定为 aarch64-linux-android');
if (!wf.includes('apk/arm64')) bad('签名/校验步骤未指向 apk/arm64 产物目录');
if (wf.includes('app-universal-release')) bad('仍有引用 universal 通用包的文件名');
ok('arm64 单架构构建约束齐全');

// 6. 前端入口与三页面
for (const f of ['src/App.tsx', 'src/main.tsx', 'src/components/Home.tsx', 'src/components/Quiz.tsx', 'src/components/Result.tsx', 'src/styles.css']) {
  if (!existsSync(join(ROOT, f))) bad(`缺少前端文件: ${f}`);
}
ok('前端入口与三页面齐全');

console.log('\n=== 自检结果 ===');
pass.forEach((m) => console.log(`  [OK]   ${m}`));
fail.forEach((m) => console.log(`  [FAIL] ${m}`));
console.log(`\n通过 ${pass.length} 项，失败 ${fail.length} 项\n`);
if (fail.length) process.exit(1);
