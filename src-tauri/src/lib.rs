//! The shell only displays `dist/`. It exposes no command and grants no
//! capability: the page has no access to the system.

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running the application");
}
