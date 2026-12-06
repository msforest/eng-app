# 英语单词闯关 · Android 版（Tauri v2）

由微信小程序 `home-organizer` 的「英语单词闯关」模块移植而来。纯本地运行：130 个单词、11 个关卡（动物入门/进阶已合并为「动物大集合」），图片与语音全部本地打包，数据存本机；仅「检查更新」会访问 GitHub Releases（走国内加速镜像）。

> 接手前先读 **`HANDOFF.md`**——那里记录了当前版本状态、发版流程与所有踩过的坑。

## 目录结构

```
word-quest-android/
├── src/
│   ├── data/words.ts        # 130 单词 + 11 关卡 + 洗牌出题（每题 4 选项）
│   ├── lib/storage.ts       # 进度持久化（key: wordQuestProgressV1）
│   ├── lib/audio.ts         # 音频队列 + 移动端首次手势解锁
│   ├── components/          # Home / Quiz / Result 三页面
│   └── styles.css           # 从原 WXSS 移植的响应式样式
├── public/assets/           # 图片（png/svg）+ 语音（mp3）
├── src-tauri/               # Rust 壳 + tauri.conf.json + 图标
└── .github/workflows/android.yml   # 云构建 workflow
```

## 本地开发（可选，需要 Node.js）

```bash
npm install
npm run dev        # 浏览器预览，端口 1420
npm run typecheck  # TS 类型检查
npm run build      # 前端产物 dist/
```

本地**不需要** Android SDK / JDK / Rust——那些只在云端构建时用到。

## 通过 GitHub Actions 构建 APK（主要方式）

### 1. 推送到 GitHub

在本目录执行（仓库需要你先在 GitHub 网页端创建，或直接 `gh repo create`）：

```bash
git init
git add .
git commit -m "feat: word quest android app via tauri v2"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

### 2. 触发构建

push 到 `main` 会自动触发；也可以在 Actions 页面手动点 **Run workflow**。

构建流程：`ubuntu-latest` → 装 JDK17 + Android SDK(API 36) + NDK r27 + Rust 四个 Android target → `tauri android init` → `tauri android build --apk` → 上传 artifact。

### 3. 发布到 GitHub Release（推荐给用户下载）

仓库首页右侧 **Releases** 入口只显示正式发布的包，不会显示 Actions artifact。把 APK 挂上去有两种方式：

**方式 A：打 tag（推荐）**

```bash
git tag v0.1.3
git push origin v0.1.3
```

`v*` tag 推送后，workflow 构建完会自动创建同名 Release 并把 APK 作为附件上传。用户打开仓库首页右侧 **Releases** 就能直接下载。

**方式 B：手动触发时勾选**

Actions 页面点 **Run workflow** → 勾选 **"把 APK 发布为 GitHub Release"** → 运行。会自动生成 `manual-<运行号>` 的 Release。

> 普通 push / PR **不会**发版，避免 Releases 被测试构建刷屏。发版步骤需要 `contents: write` 权限（workflow 已配好）。

### 4. 下载与安装

**从 Releases 下载（最简单）**：仓库首页右侧 **Releases** → 点最新版本的 `wordquest-arm64.apk` 直接下载。

**从 Actions 下载**：进入对应 run 页面 → 底部 **Artifacts** → 下载 `wordquest-android-apk`（zip）→ 解压得到 `.apk`。

本工程只构建 **arm64-v8a（64 位）单架构**包：构建命令带 `--target aarch64`，Rust 只编译 `aarch64-linux-android`，不产出 universal 通用包。优点是体积更小；前提是手机为 64 位系统（绝大多数现代机型都支持），32 位设备与 x86 模拟器不支持。

手机安装：
- 用数据线把 apk 传到手机，点击安装；
- 或 `adb install wordquest-arm64.apk`。

首次安装会提示"允许安装未知来源应用"，在设置里放行即可。

### 免费额度说明

公开仓库 Actions **完全免费不限时长**；私有仓库 Free 计划每月 2000 分钟，本 workflow 只跑 Linux runner（1x 倍率），单次构建通常 8–15 分钟，一个月构建几十次都用不完。artifact 保留 30 天，注意 `retention-days` 别设太长（存储按 GB·小时计费）。

## 已知限制

1. **APK 已自动签名**：CI 生成自签名 keystore 并缓存到 Actions Cache（可用 Secrets `KEYSTORE_BASE64` 等覆盖），可直接侧载安装；正式签名/上架 Google Play 需换正式密钥。
2. **iOS 不在本次范围**：当前只有 Android workflow。iOS 需 `macos-latest` + Apple 开发者账号签名，可后续按需添加。
3. **语音自动播放**：已做首次触摸解锁；极个别定制 WebView 若仍拦自动播放，点一下题面「🔊 点我重听」即可。
4. **图片/语音为本地资源**：全部打包进 apk，运行时不联网。
5. **关卡无解锁依赖**：App 版所有关卡可直接进入（小程序原版是顺序解锁）；每题 4 个选项（小程序为 3 个）。
6. **更新包自动清理**：安装完成（或取消/失败）后重启应用，会自动删除下载到缓存目录的 `update-*.apk` 安装包。

## 与原小程序的差异

| 项 | 小程序 | Android 版 |
|---|---|---|
| 存储 | wx.getStorageSync | localStorage（key 相同） |
| 语音 | InnerAudioContext | HTMLAudioElement + 手势解锁 |
| 振动 | wx.vibrateShort | navigator.vibrate |
| 导航 | wx.navigateTo | React 状态机（home/quiz/result） |
| 视觉 | WXSS rpx | 响应式 CSS（clamp + vw） |

题库、关卡、解锁规则、星级判定、出题洗牌逻辑与原版 **1:1 一致**。
