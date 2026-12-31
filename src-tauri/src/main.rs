#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod scan;

use std::{
    collections::BTreeMap,
    fs,
    path::PathBuf,
    time::{SystemTime, UNIX_EPOCH},
};

fn app_dir() -> Result<PathBuf, String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    exe.parent()
        .map(PathBuf::from)
        .ok_or_else(|| "No application folder".into())
}

#[tauri::command]
fn scan() -> Result<BTreeMap<&'static str, scan::Section>, String> {
    scan::run()
}

#[tauri::command]
fn save_report(html: String) -> Result<String, String> {
    let dir = app_dir()?.join("reports");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let t = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| e.to_string())?
        .as_secs();
    let path = dir.join(format!("xray-{t}.html"));
    fs::write(&path, html).map_err(|e| e.to_string())?;
    Ok(path.display().to_string())
}

fn main() {
    // Keep the WebView2 profile on the USB drive, not on the inspected laptop.
    if let Ok(dir) = app_dir() {
        std::env::set_var("WEBVIEW2_USER_DATA_FOLDER", dir.join("webview-data"));
    }
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![scan, save_report])
        .run(tauri::generate_context!())
        .expect("failed to start LAPTOP X-RAY");
}
