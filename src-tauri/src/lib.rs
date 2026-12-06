use std::fs;

use tauri::Manager;

/// 只匹配本 App 下载的 update-<版本>.apk，避免误删缓存目录中的其它文件。
fn is_update_apk(name: &str) -> bool {
    let Some(version) = name.strip_prefix("update-").and_then(|s| s.strip_suffix(".apk")) else {
        return false;
    };
    !version.is_empty()
        && version
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_'))
}

/// 应用内更新完成后（或取消/失败后）清理下载到 cacheDir 的安装包。
/// Android 更新完成会重启 App，因此前端在启动时调用此命令；
/// 只删 update-*.apk，单个文件删除失败也不阻断启动。
#[tauri::command]
fn cleanup_update_apks(app: tauri::AppHandle) -> Result<usize, String> {
    let cache_dir = app.path().app_cache_dir().map_err(|e| e.to_string())?;
    let mut removed = 0;
    for entry in fs::read_dir(&cache_dir).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        if !entry.file_type().map(|t| t.is_file()).unwrap_or(false) {
            continue;
        }
        let name = entry.file_name().to_string_lossy().into_owned();
        if is_update_apk(&name) && fs::remove_file(entry.path()).is_ok() {
            removed += 1;
        }
    }
    Ok(removed)
}

#[cfg(test)]
mod tests {
    use super::is_update_apk;

    #[test]
    fn only_matches_update_apks() {
        assert!(is_update_apk("update-0.1.7.apk"));
        assert!(!is_update_apk("update-../secret.apk"));
        assert!(!is_update_apk("update-0.1.7.apk.bak"));
        assert!(!is_update_apk("wordquest-arm64.apk"));
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // 应用内更新：下载 APK 到缓存 + 拉起系统安装器
        .plugin(tauri_plugin_upload::init())
        .plugin(tauri_plugin_android_installer::init())
        // 自定义 app 命令无需 capability 权限，前端可直接 invoke
        .invoke_handler(tauri::generate_handler![cleanup_update_apks])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
