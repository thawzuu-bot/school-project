const SETTINGS_KEY = "pantry-settings";
const STORAGE_KEY = "pantry-categories";
const NOTIFICATION_KEY = "pantry-notifications";

/* =========================
   Default settings
========================= */
const DEFAULT_SETTINGS = {
  profile: {
    username: "Thaw Zuu Naw",
    email: "example@email.com",
  },
  notifications: {
    lowStock: true,
    recommendation: false,
  },
  preferences: {
    language: "English",
    darkMode: false,
    showPercentage: true,
  },
};

/* =========================
   localStorage helpers
========================= */
function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return structuredClone(DEFAULT_SETTINGS);

    const parsed = JSON.parse(raw);

    return {
      profile: {
        ...DEFAULT_SETTINGS.profile,
        ...(parsed.profile || {}),
      },
      notifications: {
        ...DEFAULT_SETTINGS.notifications,
        ...(parsed.notifications || {}),
      },
      preferences: {
        ...DEFAULT_SETTINGS.preferences,
        ...(parsed.preferences || {}),
      },
    };
  } catch (e) {
    console.error("Failed to load settings:", e);
    return structuredClone(DEFAULT_SETTINGS);
  }
}

function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

const darkModeCheckbox = document.getElementById("dark-mode-toggle");

if (darkModeCheckbox) {
  const settings = loadSettings();
  darkModeCheckbox.checked = settings.preferences.darkMode;

  darkModeCheckbox.addEventListener("change", () => {
    const latest = loadSettings();
    latest.preferences.darkMode = darkModeCheckbox.checked;
    saveSettings(latest);

    document.body.classList.toggle("dark-mode", darkModeCheckbox.checked);
  });
}

function loadCategories() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Failed to load categories:", e);
    return [];
  }
}

function loadNotifications() {
  try {
    const raw = localStorage.getItem(NOTIFICATION_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Failed to load notifications:", e);
    return [];
  }
}

/* =========================
   State
========================= */
let settings = loadSettings();

/* =========================
   DOM refs
========================= */
const usernameInput = document.getElementById("setting-username");
const emailInput = document.getElementById("setting-email");
const saveProfileBtn = document.getElementById("save-profile-btn");

const lowStockInput = document.getElementById("setting-low-stock");
const recommendationInput = document.getElementById("setting-recommendation");

const languageSelect = document.getElementById("setting-language");
const darkModeInput = document.getElementById("setting-dark-mode");
const showPercentInput = document.getElementById("setting-show-percent");

const exportBtn = document.getElementById("export-data-btn");
const resetBtn = document.getElementById("reset-storage-btn");
const logoutBtn = document.getElementById("logout-btn");

/* =========================
   UI helpers
========================= */
function applySettingsToUI() {
  if (usernameInput) usernameInput.value = settings.profile.username || "";
  if (emailInput) emailInput.value = settings.profile.email || "";

  if (lowStockInput) lowStockInput.checked = !!settings.notifications.lowStock;
  if (recommendationInput) recommendationInput.checked = !!settings.notifications.recommendation;

  if (languageSelect) languageSelect.value = settings.preferences.language || "English";
  if (darkModeInput) darkModeInput.checked = !!settings.preferences.darkMode;
  if (showPercentInput) showPercentInput.checked = !!settings.preferences.showPercentage;

  applyTheme(settings.preferences.darkMode);
}

function applyTheme(isDark) {
  document.body.classList.toggle("dark-mode", !!isDark);
}

function saveAndSync() {
  saveSettings(settings);
  applySettingsToUI();
}

function showSavedMessage(message) {
  alert(message);
}

/* =========================
   Profile
========================= */
function saveProfile() {
  settings.profile.username = usernameInput ? usernameInput.value.trim() : "";
  settings.profile.email = emailInput ? emailInput.value.trim() : "";

  saveAndSync();
  showSavedMessage("Profile saved.");
}

/* =========================
   Notification settings
========================= */
function bindNotificationSettings() {
  if (lowStockInput) {
    lowStockInput.addEventListener("change", () => {
      settings.notifications.lowStock = lowStockInput.checked;
      saveAndSync();
    });
  }

  if (recommendationInput) {
    recommendationInput.addEventListener("change", () => {
      settings.notifications.recommendation = recommendationInput.checked;
      saveAndSync();
    });
  }
}

/* =========================
   Preferences
========================= */
function bindPreferenceSettings() {
  if (languageSelect) {
    languageSelect.addEventListener("change", () => {
      settings.preferences.language = languageSelect.value;
      saveAndSync();
    });
  }

  if (darkModeInput) {
    darkModeInput.addEventListener("change", () => {
      settings.preferences.darkMode = darkModeInput.checked;
      saveAndSync();
    });
  }

  if (showPercentInput) {
    showPercentInput.addEventListener("change", () => {
      settings.preferences.showPercentage = showPercentInput.checked;
      saveAndSync();
    });
  }
}

/* =========================
   Export / Reset / Logout
========================= */
function exportData() {
  const exportPayload = {
    exportedAt: new Date().toISOString(),
    settings: loadSettings(),
    categories: loadCategories(),
    notifications: loadNotifications(),
  };

  const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
    type: "application/json",
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "pantry-data.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function resetStorageData() {
  const ok = confirm(
    "This will delete all pantry categories, products, and notifications. Continue?"
  );
  if (!ok) return;

  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(NOTIFICATION_KEY);

  alert("Storage data has been reset.");
}

function logoutUser() {
  alert("Log out button clicked. Connect this to your real login system later.");
}

/* =========================
   Events
========================= */
if (saveProfileBtn) {
  saveProfileBtn.addEventListener("click", saveProfile);
}

bindNotificationSettings();
bindPreferenceSettings();

if (exportBtn) {
  exportBtn.addEventListener("click", exportData);
}

if (resetBtn) {
  resetBtn.addEventListener("click", resetStorageData);
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", logoutUser);
}

/* =========================
   Init
========================= */
applySettingsToUI();


/* ==========================================================================
   GLOBAL RIGHT-CLICK TO DELETE NOTIFICATION (Works on Every Page)
   ========================================================================== */
window.addEventListener("contextmenu", (e) => {
  // 1. Check if the right-click target is a notification item or nested inside one
  const notifItem = e.target.closest(".notif-item");
  if (!notifItem) return;

  // 2. Suppress the native web browser context menu
  e.preventDefault();

  // 3. Confirm window prompt to prevent accidental removals
  if (confirm("Do you want to delete this notification?")) {
    try {
      const NOTIFICATION_KEY = "pantry-notifications";
      const raw = localStorage.getItem(NOTIFICATION_KEY);
      let notifications = raw ? JSON.parse(raw) : [];

      // Extract text content and time stamps to isolate the database index
      const targetText = notifItem.querySelector(".notif-body p")?.textContent?.trim();
      const targetTime = notifItem.querySelector(".notif-time")?.textContent?.trim();

      // 4. Find the matching object entry inside your localStorage records
      const match = notifications.find(n =>
        n.text?.trim() === targetText &&
        n.time?.trim() === targetTime
      );

      if (match) {
        // Filter out the selected record
        notifications = notifications.filter(n => n.id !== match.id);
        localStorage.setItem(NOTIFICATION_KEY, JSON.stringify(notifications));
      }

      // 5. Instantly slide or remove it from the active UI viewport smoothly
      notifItem.style.transition = "all 0.2s ease";
      notifItem.style.opacity = "0";
      notifItem.style.transform = "translateX(30px)";

      setTimeout(() => {
        notifItem.remove();

        // If the current file has a local renderer active, trigger it to refresh counts
        if (typeof renderNotifications === "function") {
          renderNotifications();
        } else if (typeof render === "function") {
          render();
        }
      }, 200);

    } catch (err) {
      console.error("Failed to delete notification across pages:", err);
      notifItem.remove(); // Fallback UI removal if storage fails
    }
  }
});