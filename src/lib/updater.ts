/**
 * 应用内更新：
 * 1. 优先走国内 GitHub 加速镜像检查最新版本 + 下载 APK
 * 2. 镜像失败自动切换下一个，最后回退官方 GitHub
 * 3. 下载到 appCacheDir（FileProvider 可分享目录）
 * 4. 检查/申请「安装未知应用」权限
 * 5. 用 android-installer 插件拉起系统安装器
 * 6. 下次启动清理缓存目录里的 APK 安装包（见 cleanupUpdateApks）
 *
 * 注意：Android 不允许静默安装，最后一步必然弹出系统确认框。
 * install() resolve 只代表安装器已拉起；安装是否成功要在下次启动用 getVersion() 确认。
 */
import { getVersion } from '@tauri-apps/api/app';
import { invoke } from '@tauri-apps/api/core';
import { appCacheDir, join } from '@tauri-apps/api/path';
import { download } from '@tauri-apps/plugin-upload';
import {
  canInstall,
  install,
  requestInstallPermission,
} from 'tauri-plugin-android-installer-api';

const RELEASES_API = 'https://api.github.com/repos/msforest/eng-app/releases/latest';
const APK_NAME = 'wordquest-arm64.apk';

// 国内加速镜像（URL 前缀代理）。按优先级逐个尝试，最后一项 '' 为官方直连兜底。
// 镜像均为公开代理，仅用于拉取公开 Release 资源，不携带任何账号凭据。
const MIRRORS = [
  'https://gh-proxy.com/',
  'https://ghproxy.net/',
  'https://mirror.ghproxy.com/',
  'https://hub.gitmirror.com/',
  '',
];

function proxied(url: string, mirror: string): string {
  return mirror ? `${mirror}${url}` : url;
}

function mirrorLabel(mirror: string): string {
  return mirror ? '国内加速' : '官方源';
}

export type UpdateStage =
  | 'idle'
  | 'checking'
  | 'downloading'
  | 'permission'
  | 'installing'
  | 'done'
  | 'error';

export interface UpdateStatus {
  stage: UpdateStage;
  message: string;
  progress: number; // 0-100
  version: string;
}

export const initialStatus: UpdateStatus = {
  stage: 'idle',
  message: '',
  progress: 0,
  version: '',
};

function parseVersion(v: string): number[] {
  return v.replace(/^v/i, '').split(/[.-]/).map((n) => Number.parseInt(n, 10) || 0);
}

/** 返回 >0 表示 newer 比 current 新 */
export function isNewer(newer: string, current: string): boolean {
  const a = parseVersion(newer);
  const b = parseVersion(current);
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x !== y) return x > y;
  }
  return false;
}

type ProgressCb = (status: UpdateStatus) => void;

function emit(cb: ProgressCb, patch: Partial<UpdateStatus>) {
  cb({ ...initialStatus, ...patch });
}

interface ReleaseInfo {
  tag_name?: string;
  assets?: { name: string; browser_download_url: string }[];
}

/** 依次尝试所有镜像获取 Release 信息，返回成功使用的镜像 */
async function fetchRelease(): Promise<{ release: ReleaseInfo; mirror: string }> {
  let lastError: unknown;
  for (const mirror of MIRRORS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(proxied(RELEASES_API, mirror), {
        headers: { Accept: 'application/vnd.github+json' },
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const release = (await res.json()) as ReleaseInfo;
      if (!release || typeof release !== 'object') throw new Error('响应格式异常');
      return { release, mirror };
    } catch (error) {
      lastError = error;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error ? lastError : new Error('所有更新源均不可用');
}

/** 依次尝试所有镜像下载 APK，优先使用刚才检查成功那个 */
async function downloadApk(
  url: string,
  apkPath: string,
  onProgress: (pct: number) => void,
  preferredMirror: string,
): Promise<void> {
  const order = [preferredMirror, ...MIRRORS.filter((m) => m !== preferredMirror)];
  let lastError: unknown;
  for (const mirror of order) {
    try {
      await download(
        proxied(url, mirror),
        apkPath,
        ({ progressTotal, total }) => {
          const pct = total > 0 ? Math.min(100, Math.round((progressTotal / total) * 100)) : 0;
          onProgress(pct);
        },
        new Map([['Accept', 'application/octet-stream']]),
      );
      return;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('所有下载源均失败');
}

/**
 * 删除更新下载留在 cacheDir 的 APK 安装包（只删 update-*.apk）。
 * 在 App 启动时调用：Android 更新成功后会重启进程，此时安装包已完成使命；
 * 若用户取消安装或安装失败，也一并清掉，避免长期占用存储。
 * 桌面浏览器预览 / 清理失败时静默忽略，不影响启动。
 */
export async function cleanupUpdateApks(): Promise<void> {
  try {
    await invoke('cleanup_update_apks');
  } catch {
    // 非 Tauri 环境或清理失败：忽略
  }
}

/** 检查并安装更新；全流程通过回调把状态推给 UI */
export async function checkAndUpdate(cb: ProgressCb): Promise<void> {
  try {
    emit(cb, { stage: 'checking', message: '正在检查最新版本…' });

    const current = await getVersion();
    const { release, mirror } = await fetchRelease();
    const latest = (release.tag_name || '').replace(/^v/i, '');
    if (!latest) throw new Error('无法解析最新版本号');

    if (!isNewer(latest, current)) {
      emit(cb, {
        stage: 'done',
        message: `已是最新版本 v${current}`,
        version: current,
        progress: 100,
      });
      // 已是最新版说明上次安装成功或被取消，顺手清掉残留安装包
      await cleanupUpdateApks();
      return;
    }

    const asset = (release.assets || []).find((a) => a.name === APK_NAME);
    if (!asset) throw new Error(`最新版本未提供 ${APK_NAME}`);

    emit(cb, {
      stage: 'downloading',
      message: `正在通过${mirrorLabel(mirror)}下载 v${latest}… 0%`,
      version: latest,
      progress: 0,
    });

    const cacheDir = await appCacheDir();
    const apkPath = await join(cacheDir, `update-${latest}.apk`);
    await downloadApk(asset.browser_download_url, apkPath, (pct) => {
      emit(cb, {
        stage: 'downloading',
        message: `正在通过${mirrorLabel(mirror)}下载 v${latest}… ${pct}%`,
        version: latest,
        progress: pct,
      });
    }, mirror);

    emit(cb, {
      stage: 'permission',
      message: '正在检查安装权限…',
      version: latest,
      progress: 100,
    });

    if (!(await canInstall())) {
      emit(cb, {
        stage: 'permission',
        message: '请在设置里允许「安装未知应用」，返回后会自动继续',
        version: latest,
        progress: 100,
      });
      await requestInstallPermission();
      if (!(await canInstall())) {
        throw new Error('未获得安装权限，请在系统设置里放行后重试');
      }
    }

    emit(cb, {
      stage: 'installing',
      message: '正在打开安装界面…',
      version: latest,
      progress: 100,
    });
    await install(apkPath);

    emit(cb, {
      stage: 'done',
      message: '已打开系统安装界面，请点击「安装」完成更新',
      version: latest,
      progress: 100,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    emit(cb, { stage: 'error', message: `更新失败：${message}` });
  }
}
