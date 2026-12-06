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

// 3. 词库覆盖：从 words.ts 提取所有 w() 调用，检查图片/音频是否存在
const wordsSrc = readFileSync(join(ROOT, 'src/data/words.ts'), 'utf8');
const wordRows = [...wordsSrc.matchAll(/^\s{2}"[a-z_]+":\s*w\((.+)\),?$/gm)].map((m) => m[1]);
// w(key, word, zh, image, audio) → 提示词索引 3=image, 4=audio
const imageNames = wordRows.map((row) => [...row.matchAll(/"([^"]+)"/g)].map((m) => m[1])[3]);
const audioNames = wordRows.map((row) => [...row.matchAll(/"([^"]+)"/g)].map((m) => m[1])[4]);
const imgDir = join(ROOT, 'public/assets/images');
const audDir = join(ROOT, 'public/assets/audio');
const actualImages = new Set(readdirSync(imgDir));
const actualAudio = new Set(readdirSync(audDir));
const missingImages = imageNames.filter((n) => !actualImages.has(n));
const missingAudio = audioNames.filter((n) => !actualAudio.has(`${n}.mp3`));
if (missingImages.length) bad(`词库引用图片缺失: ${missingImages.join(', ')}`);
else ok(`词库图片引用完整 (${imageNames.length} 项)`);
if (missingAudio.length) bad(`词库音频缺失: ${missingAudio.join(', ')}`);
else ok(`词库音频引用完整 (${audioNames.length} 项)`);

const fixedAudio = ['prompt-prefix.mp3', 'correct.mp3', 'correct-chime.mp3', 'wrong.mp3'];
const missingFixed = fixedAudio.filter((n) => !actualAudio.has(n));
if (missingFixed.length) bad(`固定语音缺失: ${missingFixed.join(', ')}`);
else ok('提示/答对/答错语音齐全');

// 4. 11 个关卡（动物入门/进阶合并）、130 个单词
const levelCount = (wordsSrc.match(/^\s{4}id: "/gm) || []).length;
if (levelCount !== 11) bad(`关卡数应为 11，实测 ${levelCount}`);
else ok('关卡数 = 11（动物关卡已合并）');
const keyCount = (wordsSrc.match(/^\s{4}keys: \[/gm) || []).length;
if (keyCount !== 11) bad(`有 ${keyCount} 个关卡缺少 keys 数组`);
else ok('每个关卡均含 keys 数组');
if (wordsSrc.includes('"animal-2"')) bad('动物进阶关卡未合并');
if (!wordsSrc.includes('slice(0, 3)')) bad('每题应生成 4 个选项（1 正确 + 3 干扰）');
else ok('每题 4 个选项');
if (wordRows.length !== 130) bad(`单词数应为 130，实测 ${wordRows.length}`);
else ok('单词数 = 130');
for (const id of ['weather-1', 'action-1']) {
  if (!wordsSrc.includes(`"${id}"`)) bad(`缺少新增关卡 ${id}`);
}
ok('新增天气/动作关卡齐全');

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
if (!wf.includes('lib/arm64-v8a/')) bad('校验步骤未检查 APK 内的 arm64-v8a 原生库');
if (!wf.includes('armeabi-v7a')) bad('校验步骤未排除 32 位架构');
ok('arm64 单架构构建约束齐全');

// 6. 前端入口与三页面
for (const f of ['src/App.tsx', 'src/main.tsx', 'src/components/Home.tsx', 'src/components/Quiz.tsx', 'src/components/Result.tsx', 'src/styles.css']) {
  if (!existsSync(join(ROOT, f))) bad(`缺少前端文件: ${f}`);
}
ok('前端入口与三页面齐全');

// 7. 答题交互：5 秒倒计时 + 手动下一题 + 答对音效
const quizSrc = readFileSync(join(ROOT, 'src/components/Quiz.tsx'), 'utf8');
for (const needle of ['CORRECT_CHIME_AUDIO', 'startCountdown', 'handleNextTap', 'nextCountdown', 'setInterval']) {
  if (!quizSrc.includes(needle)) bad(`Quiz 缺少交互逻辑: ${needle}`);
}
const cssSrc = readFileSync(join(ROOT, 'src/styles.css'), 'utf8');
if (!cssSrc.includes('.next-button')) bad('styles.css 缺少下一题按钮样式');
ok('倒计时/下一题按钮/答对音效逻辑齐全');

// 8. 返回能力：界面返回按钮 + Android 物理返回键监听
const appSrc = readFileSync(join(ROOT, 'src/App.tsx'), 'utf8');
if (!quizSrc.includes('onBack')) bad('Quiz 缺少 onBack 返回回调');
if (!quizSrc.includes('back-button')) bad('Quiz 页面缺少返回按钮');
if (!appSrc.includes('onBackButtonPress')) bad('App 未监听 Android 物理返回键');
if (!appSrc.includes("isRootView")) bad('首页未交还系统返回键行为');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
if (!pkg.dependencies?.['@tauri-apps/api']) bad('package.json 缺少 @tauri-apps/api 依赖');
ok('界面返回按钮 + Android 返回键监听齐全');

// 9. 刘海屏 / 状态栏安全区适配
if (!cssSrc.includes('env(safe-area-inset-top')) bad('styles.css 未使用 safe-area-inset-top');
if (!cssSrc.includes('env(safe-area-inset-bottom')) bad('styles.css 未使用 safe-area-inset-bottom');
if (!cssSrc.includes('--top-guard')) bad('styles.css 缺少 Android WebView 顶部安全区兜底');
if (!/viewport-fit=cover/.test(readFileSync(join(ROOT, 'index.html'), 'utf8'))) bad('index.html 缺少 viewport-fit=cover');
ok('刘海屏安全区适配齐全（含 WebView 兜底）');

// 10. 应用内更新：Rust 插件 + 权限 + 前端下载/安装链路
const libRs = readFileSync(join(ROOT, 'src-tauri/src/lib.rs'), 'utf8');
const cargoToml = readFileSync(join(ROOT, 'src-tauri/Cargo.toml'), 'utf8');
const caps = readFileSync(join(ROOT, 'src-tauri/capabilities/default.json'), 'utf8');
const updaterSrc = readFileSync(join(ROOT, 'src/lib/updater.ts'), 'utf8');
const pkg2 = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
if (!cargoToml.includes('tauri-plugin-upload')) bad('Cargo.toml 缺少 upload 插件');
if (!cargoToml.includes('tauri-plugin-android-installer')) bad('Cargo.toml 缺少 android-installer 插件');
if (!libRs.includes('tauri_plugin_upload::init()')) bad('lib.rs 未注册 upload 插件');
if (!libRs.includes('tauri_plugin_android_installer::init()')) bad('lib.rs 未注册 installer 插件');
if (!caps.includes('upload:default')) bad('capability 缺少 upload:default');
if (!caps.includes('android-installer:default')) bad('capability 缺少 android-installer:default');
if (!pkg2.dependencies?.['@tauri-apps/plugin-upload']) bad('package.json 缺少 @tauri-apps/plugin-upload');
if (!pkg2.dependencies?.['tauri-plugin-android-installer-api']) bad('package.json 缺少 installer API 包');
for (const needle of ['releases/latest', 'appCacheDir', 'canInstall', 'requestInstallPermission', 'install(apkPath)']) {
  if (!updaterSrc.includes(needle)) bad(`updater.ts 缺少更新链路: ${needle}`);
}
if (!readFileSync(join(ROOT, 'src/components/Home.tsx'), 'utf8').includes('UpdateCard')) bad('首页未挂更新按钮');
ok('应用内更新链路齐全');

// 11. 更新完成后清理 APK 安装包：Rust 命令 + 前端启动时调用
if (!libRs.includes('#[tauri::command]') || !libRs.includes('cleanup_update_apks')) bad('lib.rs 缺少 cleanup_update_apks 命令');
if (!libRs.includes('generate_handler![cleanup_update_apks]')) bad('lib.rs 未注册 cleanup 命令的 invoke handler');
if (!libRs.includes('app_cache_dir()')) bad('cleanup 命令未限定在 cacheDir');
if (!updaterSrc.includes("invoke('cleanup_update_apks')")) bad('updater.ts 未调用 cleanup 命令');
const appSrc2 = readFileSync(join(ROOT, 'src/App.tsx'), 'utf8');
if (!appSrc2.includes('cleanupUpdateApks()')) bad('App 启动时未清理残留 APK');
ok('更新后 APK 自动清理链路齐全');

console.log('\n=== 自检结果 ===');
pass.forEach((m) => console.log(`  [OK]   ${m}`));
fail.forEach((m) => console.log(`  [FAIL] ${m}`));
console.log(`\n通过 ${pass.length} 项，失败 ${fail.length} 项\n`);
if (fail.length) process.exit(1);
