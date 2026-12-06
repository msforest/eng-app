#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // 应用内更新：下载 APK 到缓存 + 拉起系统安装器
        .plugin(tauri_plugin_upload::init())
        .plugin(tauri_plugin_android_installer::init())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
