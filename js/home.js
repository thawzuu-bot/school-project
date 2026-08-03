// Toggle Notification Panel Visibility
document.getElementById('topbar-notif').addEventListener('click', function () {
  document.getElementById('notif-panel').classList.toggle('open');
});

const NOTIFICATION_KEY = "pantry-notifications";

// Helper to load notifications from localStorage
function loadNotifications() {
  try {
    const raw = localStorage.getItem(NOTIFICATION_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Failed to load notifications:", e);
    return [];
  }
}

// Helper to save notifications back to localStorage
function saveNotifications(notifications) {
  try {
    localStorage.setItem(NOTIFICATION_KEY, JSON.stringify(notifications));
  } catch (e) {
    console.error("Failed to save notifications:", e);
  }
}

/* ==========================================================================
   DYNAMIC NOTIFICATION RENDERER FOR HOME PAGE (MATCHING STORAGE PAGE STYLE)
   ========================================================================== */
function renderHomeNotifications() {
  const container = document.getElementById("notif-list");
  if (!container) return;

  const notifications = loadNotifications();

  // If there are no notifications, show the empty placeholder layout
  if (notifications.length === 0) {
    container.innerHTML = `
      <div class="notif-empty">
        <i class="ti ti-bell-off"></i>
        <p>No notifications yet</p>
        <span>You'll see updates about your storage and categories here</span>
      </div>
    `;
    return;
  }

  // Clear out container to render items dynamically
  container.innerHTML = "";

  notifications.forEach((noti) => {
    const itemEl = document.createElement("div");
    itemEl.className = `notif-item ${noti.read ? "read" : "unread"}`;

    // Renders the clean text-only layout from your storage page view
    itemEl.innerHTML = `
      <div class="notif-body">
        <p>${noti.text}</p>
        <span class="notif-time">${noti.time}</span>
      </div>
      ${!noti.read ? '<div class="notif-unread-dot"></div>' : ''}
    `;

    container.appendChild(itemEl);
  });
}
/* ==========================================================================
   GLOBAL RIGHT-CLICK TO DELETE NOTIFICATION
   ========================================================================== */
window.addEventListener("contextmenu", (e) => {
  const notifItem = e.target.closest(".notif-item");
  if (!notifItem) return;

  e.preventDefault();

  if (confirm("Do you want to delete this notification?")) {
    try {
      let notifications = loadNotifications();

      const targetText = notifItem.querySelector(".notif-body p")?.textContent?.trim();
      const targetTime = notifItem.querySelector(".notif-time")?.textContent?.trim();

      const match = notifications.find(n =>
        n.text?.trim() === targetText &&
        n.time?.trim() === targetTime
      );

      if (match) {
        notifications = notifications.filter(n => n.id !== match.id);
        saveNotifications(notifications);
      }

      // Smooth visual dismissal
      notifItem.style.transition = "all 0.2s ease";
      notifItem.style.opacity = "0";
      notifItem.style.transform = "translateX(30px)";

      setTimeout(() => {
        // Re-render layout completely to handle empty placeholders properly if all get deleted
        renderHomeNotifications();
      }, 200);

    } catch (err) {
      console.error("Failed to delete notification:", err);
      notifItem.remove();
    }
  }
});

// Run rendering loop immediately when page finishes launching
document.addEventListener("DOMContentLoaded", renderHomeNotifications);

// Synchronize notification adjustments if active items change while looking at other open browser tabs
window.addEventListener("storage", (e) => {
  if (e.key === NOTIFICATION_KEY) {
    renderHomeNotifications();
  }
});