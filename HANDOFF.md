# HANDOFF · 英语单词闯关 Android 版交接说明

> 用途：本文件是给"新会话/新助手/新开发者"的完整交接材料。只要让助手先读这份文件，
> 就能在不依赖任何历史对话的情况下继续本工程。

## 一、项目是什么、在哪里

- **项目**：把微信小程序「英语单词闯关」（源码在 `C:\Users\86157\WorkBuddy\2026-11-21-20-59-47\home-organizer`）移植为 Android App。
- **工程目录**：`C:\Users\86157\WorkBuddy\2026-12-01-22-01-49\word-quest-android`
- **技术栈**：Tauri v2 + React + TypeScript + Vite；Android 云端构建（本机不需要 Android SDK/JDK/Rust）。
- **GitHub 仓库**：https://github.com/msforest/eng-app （remote 名 `origin`，分支 `main`）
- **当前版本**：v0.1.7（发布于 2026-12-06）
- **最新 Release**：https://github.com/msforest/eng-app/releases/tag/v0.1.7 → 附件 `wordquest-arm64.apk`（已签名，仅 arm64-v8a）
- **历史版本**：v0.1.0 ~ v0.1.6 全部保留可回滚。

## 二、当前功能状态（v0.1.6）

- 130 词 / 11 关；动物入门 + 动物进阶已合并为「动物大集合」（20 词）。
- 每题 **4 个选项**（1 正确 + 3 干扰），2×2 网格布局。
- 所有关卡**无解锁依赖**，可直接进入。
- 答题：图片选项、语音队列、答对振动、5 秒倒计时 + 手动下一题、庆祝动画、答题页返回按钮。
- Android 物理返回键：非首页接管（`onBackButtonPress`），首页交还系统。
- 刘海屏：`viewport-fit=cover` + `--top-guard: max(env(safe-area-inset-top), 32px)` 兜底（Android WebView 的 env() 可能恒为 0）。
- 桌面图标：蓝底白 A + 金星星，主体占画布 80%、四周留白（`scripts/generate-app-icon.mjs` 的 `INNER_RATIO=0.8`）。
- 应用内更新按钮：检查 GitHub Release → 国内加速镜像下载 APK → 拉起系统安装器（不能静默安装，Android 限制）；更新完成（或取消/失败）后下次启动自动删除 cacheDir 里的 `update-*.apk`（Rust 命令 `cleanup_update_apks`，`src/App.tsx` 挂载时调用）。

## 三、常用命令

```bash
cd C:\Users\86157\WorkBuddy\2026-12-01-22-01-49\word-quest-android

node scripts/selfcheck.mjs        # 自检（当前 18/18），改完代码先跑这个
npm run typecheck                  # TS 类型
rm -rf dist && npm run build       # 前端构建（必须先手动删 dist，沙箱会拦 Vite 的 emptyOutDir）
node scripts/sync-words.mjs "C:\Users\86157\WorkBuddy\2026-11-21-20-59-47\home-organizer\utils\wq-words.js"
                                   # 从小程序源码重新同步词库（会自动保留动物关合并定制）
node scripts/generate-app-icon.mjs # 重新生成图标（改图标后必须执行）
npx tauri icon src-tauri/icons/icon.png   # 生成 Android/iOS mipmap（改图标后必须执行）
node scripts/push-via-api.mjs "commit message" [branch]  # git push 502 时的替代推送方式
```

## 四、发版流程（每版必走）

1. 升版本号（三处必须同步）：`package.json`、`src-tauri/tauri.conf.json`、`src-tauri/Cargo.toml`。
2. `node scripts/selfcheck.mjs` + `rm -rf dist && npm run build` 全绿。
3. `git add -A && git commit -m "..."`，然后打 tag：
   ```bash
   git push origin main
   git tag v0.1.7
   git push origin v0.1.7
   ```
   （若 push 失败见下文"坑 4"，用 API 推送 + API 建 tag。）
4. GitHub Actions 构建（约 5-15 分钟），tag 触发的 run 全绿后自动创建同名 Release 并上传 `wordquest-arm64.apk`。用
   `curl -s https://api.github.com/repos/msforest/eng-app/releases/tags/v0.1.x` 确认附件与 sha256。

## 五、踩过的坑（重要，别重复踩）

1. **Vite 构建前必须 `rm -rf dist`**：沙箱的删除保护会拦 `emptyOutDir`，导致构建失败。
2. **Android 启动图标**：只改 `src-tauri/icons/icon.png` 没用，Android 用的是 `src-tauri/icons/android/mipmap-*`。
   改图标 = 跑 generate-app-icon.mjs → 跑 `npx tauri icon src-tauri/icons/icon.png` → 提交。
3. **workflow 里 `tauri android init` 之后必须显式跑 `tauri icon`**（步骤名 `Generate Android launcher icons from app icon`），
   否则 CI 每次都生成默认 Tauri 图标。顺序不能颠倒（先 init 才有 gen 目录）。
4. **git push 不稳定**：本机代理对 github.com 经常 SSL handshake 失败 / CONNECT 502，但 api.github.com 可用。
   备选方案：`node scripts/push-via-api.mjs "msg"`。注意：API 推送产生的远端 sha 与本地 commit 不同，
   本地要 `git fetch` 后对齐（fetch 也 502 时，本地保留同内容不同 sha 亦可，后续以 API 推送为准）。
   tag 必须指向**远端** commit sha（用 API `POST /git/refs` 创建）。
5. **arm64 校验以 APK 内 `.so` 为准**：Tauri 即使 `--target aarch64`，输出目录仍叫 `apk/universal/`，别按目录名判断。
6. **版本号三处同步**，且只增不覆：同一版本号禁止重复出包。
7. **GitHub Actions 表达式解析器**：workflow 里避免含中文/`#` 的复杂 `format()` 表达式（会报 expression is not closed）。
8. **Android WebView 的 `env(safe-area-inset-top)` 可能恒为 0**：安全区已用 `--top-guard` 32px 兜底，别删。
9. **更新镜像**：`gh-proxy.com` 实测可用；ghproxy.net / mirror.ghproxy.com / hub.gitmirror.com 在部分网络超时，
   所以 updater.ts 里按优先级逐个试、最后官方直连兜底。改镜像列表只动 `src/lib/updater.ts` 的 `MIRRORS`。
10. **签名 keystore**：CI 自动生成自签名 keystore 并缓存在 Actions Cache（key: `wordquest-signing-keystore-v1`）。
    千万不要清掉这个 cache，否则后续版本签名不一致、用户无法覆盖安装。可在仓库 Secrets 配 `KEYSTORE_BASE64` 等覆盖。
11. **动物关合并定制在 `scripts/sync-words.mjs` 里**（不在 words.ts 手改），重新同步词库不会丢。

## 六、还没做 / 可做的方向

- iOS 版（需 macOS runner + Apple 开发者账号）。
- 正式签名密钥 + 上架 Google Play。
- 词库内容继续扩充（改小程序 wq-words.js 后用 sync-words.mjs 同步）。
- 应用内更新的灰度/强制更新策略。

## 七、新会话如何快速接手

对新助手说一句即可：

> 继续开发 `C:\Users\86157\WorkBuddy\2026-12-01-22-01-49\word-quest-android` 这个 Tauri Android 工程，
> 先读它的 `HANDOFF.md` 和 `README.md`，然后按我的需求继续。

另外，工作区记忆 `C:\Users\86157\WorkBuddy\2026-12-01-22-01-49\.workbuddy\memory\2026-12-06.md`
里还有每一天的详细开发日志（含各版本的踩坑细节），可在需要时让助手查阅。
