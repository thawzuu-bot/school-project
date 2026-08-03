const NOTIFICATION_KEY = "pantry-notifications";

/* =========================
   DOM refs
========================= */
const bell = document.getElementById("topbar-notif");
const panel = document.getElementById("notif-panel");
const list = document.getElementById("notif-list");
const dot = document.getElementById("notif-bell-dot");
const markReadBtn = document.querySelector(".notif-mark-read");

const tabs = document.querySelectorAll(".notif-tab");

let currentTab = "all"; // "all" | "unread"

/* =========================
   localStorage helpers
========================= */
function getNotifications() {
  try {
    const raw = localStorage.getItem(NOTIFICATION_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Failed to load notifications:", e);
    return [];
  }
}

function saveNotifications(data) {
  try {
    localStorage.setItem(NOTIFICATION_KEY, JSON.stringify(data));
  } catch (e) {
    console.error("Failed to save notifications:", e);
  }
}

/* =========================
   helpers
========================= */
function getFilteredNotifications() {
  const notifications = getNotifications();

  if (currentTab === "unread") {
    return notifications.filter((n) => !n.read);
  }

  return notifications;
}

function hasUnreadNotifications() {
  return getNotifications().some((n) => !n.read);
}

function setActiveTabUI() {
  tabs.forEach((tab) => {
    const tabName = tab.textContent.trim().toLowerCase();
    tab.classList.toggle("active", tabName === currentTab);
  });
}

/* =========================
   render
========================= */
function renderNotifications() {
  if (!list) return;

  const notifications = getNotifications();
  const filtered = getFilteredNotifications();

  if (filtered.length === 0) {
    const emptyMessage =
      currentTab === "unread"
        ? "No unread notifications"
        : "No notifications yet";

    const emptySub =
      currentTab === "unread"
        ? "Everything has been read."
        : "You’ll see updates about storage and recommendations here";

    list.innerHTML = `
      <div class="notif-empty">
        <p>${emptyMessage}</p>
        <span>${emptySub}</span>
      </div>
    `;

    if (dot) {
      dot.style.display = hasUnreadNotifications() ? "block" : "none";
    }

    return;
  }

  list.innerHTML = filtered
    .map((n) => {
      return `
        <div class="notif-item ${n.read ? "read" : "unread"}" data-id="${n.id}">
          <div class="notif-body">
            <p>${n.text}</p>
            <span class="notif-time">${n.time || ""}</span>
          </div>
          ${!n.read ? '<span class="notif-unread-dot"></span>' : ""}
        </div>
      `;
    })
    .join("");

  if (dot) {
    dot.style.display = notifications.some((n) => !n.read) ? "block" : "none";
  }
}

/* =========================
   actions
========================= */
function markAllAsRead() {
  const notifications = getNotifications().map((n) => ({
    ...n,
    read: true,
  }));

  saveNotifications(notifications);
  renderNotifications();
}

function markOneAsRead(notificationId) {
  const notifications = getNotifications().map((n) => {
    if (String(n.id) === String(notificationId)) {
      return { ...n, read: true };
    }
    return n;
  });

  saveNotifications(notifications);
  renderNotifications();
}

/* =========================
   events
========================= */

// Bell open/close
if (bell && panel) {
  bell.addEventListener("click", (e) => {
    e.stopPropagation();
    panel.classList.toggle("open");
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".notif-wrap")) {
      panel.classList.remove("open");
    }
  });
}

// Mark all as read
if (markReadBtn) {
  markReadBtn.addEventListener("click", () => {
    markAllAsRead();
  });
}

// Tabs: All / Unread
tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const tabName = tab.textContent.trim().toLowerCase();

    if (tabName === "all" || tabName === "unread") {
      currentTab = tabName;
      setActiveTabUI();
      renderNotifications();
    }
  });
});

// Click one notification = mark it as read
if (list) {
  list.addEventListener("click", (e) => {
    const item = e.target.closest(".notif-item");
    if (!item) return;

    const id = item.dataset.id;
    if (!id) return;

    markOneAsRead(id);
  });
}

// If notifications change in another page/tab, refresh UI
window.addEventListener("storage", (e) => {
  if (e.key === NOTIFICATION_KEY) {
    renderNotifications();
  }
});

// If user comes back to this tab/page, refresh too
window.addEventListener("focus", () => {
  renderNotifications();
});

/* =========================
   init
========================= */
setActiveTabUI();
renderNotifications();