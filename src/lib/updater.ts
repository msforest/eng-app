/**
 * 应用内更新：
 * 1. 读 GitHub Releases API 拿最新 tag 与 APK 直链
 * 2. 用 upload 插件把 APK 下载到 appCacheDir（FileProvider 可分享目录）
 * 3. 检查/申请「安装未知应用」权限
 * 4. 用 android-installer 插件拉起系统安装器
 *
 * 注意：Android 不允许静默安装，最后一步必然弹出系统确认框。
 * install() resolve 只代表安装器已拉起；安装是否成功要在下次启动用 getVersion() 确认。
 */
import { getVersion } from '@tauri-apps/api/app';
import { appCacheDir, join } from '@tauri-apps/api/path';
import { download } from '@tauri-apps/plugin-upload';
import {
  canInstall,
  install,
  requestInstallPermission,
} from 'tauri-plugin-android-installer-api';

const RELEASES_API = 'https://api.github.com/repos/msforest/eng-app/releases/latest';
const APK_NAME = 'wordquest-arm64.apk';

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

/** 检查并安装更新；全流程通过回调把状态推给 UI */
export async function checkAndUpdate(cb: ProgressCb): Promise<void> {
  try {
    emit(cb, { stage: 'checking', message: '正在检查最新版本…' });

    const current = await getVersion();
    const res = await fetch(RELEASES_API, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) throw new Error(`检查更新失败（HTTP ${res.status}）`);
    const release = (await res.json()) as {
      tag_name?: string;
      assets?: { name: string; browser_download_url: string }[];
    };
    const latest = (release.tag_name || '').replace(/^v/i, '');
    if (!latest) throw new Error('无法解析最新版本号');

    if (!isNewer(latest, current)) {
      emit(cb, {
        stage: 'done',
        message: `已是最新版本 v${current}`,
        version: current,
        progress: 100,
      });
      return;
    }

    const asset = (release.assets || []).find((a) => a.name === APK_NAME);
    if (!asset) throw new Error(`最新版本未提供 ${APK_NAME}`);

    emit(cb, {
      stage: 'downloading',
      message: `正在下载 v${latest}… 0%`,
      version: latest,
      progress: 0,
    });

    const cacheDir = await appCacheDir();
    const apkPath = await join(cacheDir, `update-${latest}.apk`);
    await download(
      asset.browser_download_url,
      apkPath,
      ({ progressTotal, total }) => {
        const pct = total > 0 ? Math.min(100, Math.round((progressTotal / total) * 100)) : 0;
        emit(cb, {
          stage: 'downloading',
          message: `正在下载 v${latest}… ${pct}%`,
          version: latest,
          progress: pct,
        });
      },
      new Map([['Accept', 'application/octet-stream']]),
    );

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
