import { useEffect, useState } from 'react';
import { getVersion } from '@tauri-apps/api/app';
import { checkAndUpdate, initialStatus, UpdateStatus } from '../lib/updater';

export default function UpdateCard() {
  const [status, setStatus] = useState<UpdateStatus>(initialStatus);
  const [currentVersion, setCurrentVersion] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getVersion().then(setCurrentVersion).catch(() => setCurrentVersion(''));
  }, []);

  const onUpdate = () => {
    if (busy) return;
    setBusy(true);
    checkAndUpdate(setStatus).finally(() => setBusy(false));
  };

  const showProgress = status.stage === 'downloading';

  return (
    <div className="card update-card">
      <div className="update-row">
        <div className="update-info">
          <span className="update-title">检查更新</span>
          <span className="update-version">
            当前版本 v{currentVersion || '—'}
          </span>
        </div>
        <button
          type="button"
          className="update-button"
          onClick={onUpdate}
          disabled={busy}
        >
          {busy ? '更新中…' : '立即更新'}
        </button>
      </div>

      {showProgress && (
        <div className="update-progress">
          <div className="update-progress-fill" style={{ width: `${status.progress}%` }} />
        </div>
      )}

      {status.message && (
        <div className={`update-message${status.stage === 'error' ? ' update-error' : ''}`}>
          {status.message}
        </div>
      )}

      <div className="update-hint">
        更新包来自 GitHub Releases，已启用国内加速；安装时系统会要求确认，「安装未知应用」权限仅需授权一次。安装完成后重启应用会自动删除安装包。
      </div>
    </div>
  );
}
