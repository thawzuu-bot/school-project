const SETTINGS_KEY = "pantry-settings";

function loadThemeSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    console.error("Failed to load theme settings:", e);
    return null;
  }
}

function applyTheme() {
  const settings = loadThemeSettings();
  const darkMode = settings?.preferences?.darkMode ?? false;

  document.body.classList.toggle("dark-mode", darkMode);
}

document.addEventListener("DOMContentLoaded", applyTheme);