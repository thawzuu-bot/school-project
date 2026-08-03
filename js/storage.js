const STORAGE_KEY = "pantry-categories";
const NOTIFICATION_KEY = "pantry-notifications";
const SETTINGS_KEY = "pantry-settings";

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
    expiration: true,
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
function loadCategories() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Failed to load categories from localStorage:", e);
    return [];
  }
}

function saveCategories(categories) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(categories));
  } catch (e) {
    console.error("Failed to save categories to localStorage:", e);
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

function saveNotifications(notifications) {
  try {
    localStorage.setItem(NOTIFICATION_KEY, JSON.stringify(notifications));
  } catch (e) {
    console.error("Failed to save notifications:", e);
  }
}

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

function addNotification(text) {
  const notifications = loadNotifications();

  notifications.unshift({
    id: Date.now(),
    text,
    time: new Date().toLocaleString(),
    read: false,
  });

  saveNotifications(notifications);
  renderNotifications(); // Updates UI instantly if open
}

/* ==========================================================================
   NOTIFICATION SYSTEM ACTIONS (Right-Click Removal Feature Fixed globally)
   ========================================================================== */
function deleteNotification(notificationId) {
  let notifications = loadNotifications();
  notifications = notifications.filter(n => n.id !== notificationId);
  saveNotifications(notifications);
  renderNotifications();
}

function renderNotifications() {
  const container = document.getElementById("notif-list") || document.querySelector(".notif-list-container");
  if (!container) return;

  const notifications = loadNotifications();
  container.innerHTML = "";

  if (notifications.length === 0) {
    container.innerHTML = `<div style="padding: 16px; color: #888; text-align: center; font-size: 13px;">No notifications</div>`;
    return;
  }

  notifications.forEach((noti) => {
    const itemEl = document.createElement("div");
    itemEl.className = `notif-item ${noti.read ? "read" : "unread"}`;

    itemEl.innerHTML = `
      <div class="notif-avatar warn">⚠️</div>
      <div class="notif-body">
        <p>${noti.text}</p>
        <span class="notif-time">${noti.time}</span>
      </div>
      ${!noti.read ? '<div class="notif-unread-dot"></div>' : ''}
    `;

    // Hooking up Context Menu Event for standard Right Click actions
    itemEl.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (confirm("Do you want to delete this notification?")) {
        deleteNotification(noti.id);
      }
    });

    container.appendChild(itemEl);
  });
}

/* =========================
   Product / category helpers
========================= */
function productPct(prod) {
  const max = prod.maxQuantity;
  if (!max || max <= 0) return 0;

  const pct = (prod.quantity / max) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

function categoryPct(cat) {
  if (!cat.products.length) return 0;

  const total = cat.products.reduce((sum, p) => sum + productPct(p), 0);
  return Math.round(total / cat.products.length);
}

function overallPct(categories) {
  const allProducts = categories.flatMap((c) => c.products);
  if (!allProducts.length) return 0;

  const total = allProducts.reduce((sum, p) => sum + productPct(p), 0);
  return Math.round(total / allProducts.length);
}

function colorForPct(pct) {
  if (pct <= 30) return "#f87171";  // Beautiful Red when under or equal to 30%
  if (pct <= 60) return "#facc15";  // Vibrant Yellow from 31% up to 60%
  return "#4ade80";                 // Clean Green from 61% to 100%
}

function findProductById(productId) {
  const categories = loadCategories();

  for (const category of categories) {
    const product = category.products.find((p) => p.id === productId);
    if (product) {
      return {
        categories,
        category,
        product,
      };
    }
  }

  return null;
}

function findFreshProduct(productId) {
  const found = findProductById(productId);
  if (!found) return null;

  return {
    ...found.product,
    categoryName: found.category.name,
    categoryId: found.category.id,
  };
}

function updateProductQuantity(productId, newQuantity) {
  const found = findProductById(productId);
  if (!found) return null;

  const { categories, category, product } = found;

  const safeQuantity = Math.max(
    0,
    Math.min(product.maxQuantity, Number(newQuantity))
  );

  const oldPct = productPct(product);
  product.quantity = safeQuantity;
  saveCategories(categories);

  const newPct = productPct(product);

  const settings = loadSettings();
  const lowStockEnabled = settings.notifications.lowStock ?? true;

  // Triggers alert if threshold falls below 30% dynamically
  if (lowStockEnabled && oldPct > 30 && newPct <= 30) {
    addNotification(`${product.name} is running low in ${category.name}.`);
  }

  return {
    ...product,
    categoryName: category.name,
    categoryId: category.id,
  };
}

function savePhoto(productId, dataUrl) {
  const found = findProductById(productId);
  if (!found) return;

  found.product.photo = dataUrl;
  saveCategories(found.categories);
}

/* =========================
   Gauge SVG builders (Dynamic Theme Update)
   ========================================= */
function halfGaugeSVG(pct, color) {
  const cx = 75;
  const cy = 90;
  const r = 60;

  const total = Math.PI * r;
  const filled = (pct / 100) * total;
  const angle = Math.PI - (pct / 100) * Math.PI;
  const dx = (cx + r * Math.cos(angle)).toFixed(1);
  const dy = (cy - r * Math.sin(angle)).toFixed(1);

  return `
    <svg width="150" height="100" viewBox="0 0 150 100" style="display:block;margin:0 auto">
      <path
        d="M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}"
        fill="none"
        stroke="var(--gauge-track, #e0e0e0)"
        stroke-width="11"
        stroke-linecap="round"
      />
      <path
        d="M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}"
        fill="none"
        stroke="${color}"
        stroke-width="11"
        stroke-linecap="round"
        stroke-dasharray="${filled.toFixed(1)} ${(total + 10).toFixed(1)}"
      />
      <circle cx="${dx}" cy="${dy}" r="6" fill="#d0d0d0" stroke="#bbb" stroke-width="1" />
      <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="20" font-weight="700" class="gauge-percentage-text">${pct}%</text>
    </svg>
  `;
}

function fullGaugeSVG(pct) {
  const cx = 70;
  const cy = 70;
  const r = 54;
  const circ = 2 * Math.PI * r;
  const green = (pct / 100) * circ;
  const tan = 0.15 * circ;

  return `
    <svg width="140" height="140" viewBox="0 0 140 140" style="display:block;margin:0 auto">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--gauge-track, #e0e0e0)" stroke-width="12" />
      <circle
        cx="${cx}"
        cy="${cy}"
        r="${r}"
        fill="none"
        stroke="#4ade80"
        stroke-width="12"
        stroke-dasharray="${green.toFixed(1)} ${(circ - green).toFixed(1)}"
        stroke-dashoffset="${(circ * 0.25).toFixed(1)}"
        stroke-linecap="round"
      />
      <circle
        cx="${cx}"
        cy="${cy}"
        r="${r}"
        fill="none"
        stroke="var(--gauge-accent, #a8a07a)"
        stroke-width="12"
        stroke-dasharray="${tan.toFixed(1)} ${(circ - tan).toFixed(1)}"
        stroke-dashoffset="${(circ * 0.25 - green).toFixed(1)}"
        stroke-linecap="round"
      />
      <text x="${cx}" y="${cy + 8}" text-anchor="middle" font-size="22" font-weight="700" class="gauge-percentage-text">${pct}%</text>
    </svg>
  `;
}

/* =========================
   Render
========================= */
function render() {
  const categories = loadCategories();
  const settings = loadSettings();
  const showPercentage = settings.preferences.showPercentage ?? true;

  const gaugesEl = document.getElementById("gauges");
  const productsEl = document.getElementById("products");
  const emptyEl = document.getElementById("storage-empty");

  if (!gaugesEl || !productsEl) return;

  gaugesEl.innerHTML = "";
  productsEl.innerHTML = "";

  const allProducts = categories.flatMap((category) =>
    category.products.map((product) => ({
      ...product,
      categoryName: category.name,
      categoryId: category.id,
    }))
  );

  const hasAnyProducts = allProducts.length > 0;

  if (emptyEl) {
    emptyEl.style.display = hasAnyProducts ? "none" : "block";
  }

  gaugesEl.style.display = hasAnyProducts ? "" : "none";
  productsEl.style.display = hasAnyProducts ? "" : "none";

  if (!hasAnyProducts) return;

  const totalCard = document.createElement("div");
  totalCard.className = "gauge-card main";
  totalCard.innerHTML = `
    <div class="gauge-title">Total Storage</div>
    ${fullGaugeSVG(overallPct(categories))}
  `;
  gaugesEl.appendChild(totalCard);

  categories.forEach((category) => {
    const pct = categoryPct(category);

    const card = document.createElement("div");
    card.className = "gauge-card";
    card.innerHTML = `
      <div class="gauge-title">${category.name}</div>
      ${halfGaugeSVG(pct, colorForPct(pct))}
    `;
    gaugesEl.appendChild(card);
  });

  allProducts.forEach((prod) => {
    const pct = productPct(prod);
    const color = colorForPct(pct);
    const amountLabel = prod.unit
      ? `${prod.quantity} / ${prod.maxQuantity} ${prod.unit}`
      : `${prod.quantity} / ${prod.maxQuantity}`;

    const card = document.createElement("div");
    card.className = "product-card";

    card.innerHTML = `
      <div class="product-name">${prod.name}</div>
      <div class="product-img">
        ${prod.photo
        ? `<img src="${prod.photo}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:6px" />`
        : prod.emoji || "📦"
      }
      </div>
      <div class="prog-wrap">
        <div class="prog-fill" style="width:${pct}%;background:${color}"></div>
        ${showPercentage
        ? `<span class="prog-label">${pct}%</span>`
        : ""
      }
        <div class="prog-dot" style="left: calc(${pct}% - (${pct} / 100 * 14px)); background: #fff;"></div>
      </div>
      <div class="product-amount">${amountLabel}</div>
    `;

    card.addEventListener("click", () => openProductModal(prod));
    productsEl.appendChild(card);
  });

  renderNotifications();
}

/* =========================
   Product detail popup
========================= */
let activeProduct = null;

function openProductModal(prod) {
  activeProduct = prod;
  fillModal(prod);

  const overlay = document.getElementById("modal-overlay");
  if (overlay) {
    overlay.classList.add("open");
  }
}

function closeProductModal() {
  activeProduct = null;

  const overlay = document.getElementById("modal-overlay");
  if (overlay) {
    overlay.classList.remove("open");
  }
}

function fillModal(prod) {
  const pct = productPct(prod);
  const unit = prod.unit || "";
  const spent = Math.max(0, prod.maxQuantity - prod.quantity);
  const left = prod.quantity;

  document.getElementById("modal-name").textContent = prod.name;

  const emojiEl = document.getElementById("modal-img-emoji");
  const photoEl = document.getElementById("modal-img-photo");
  const hintEl = document.getElementById("modal-img-hint");

  if (prod.photo) {
    photoEl.src = prod.photo;
    photoEl.style.display = "block";
    emojiEl.style.display = "none";
    hintEl.style.display = "none";
  } else {
    photoEl.style.display = "none";
    emojiEl.style.display = "block";
    emojiEl.textContent = prod.emoji || "📦";
    hintEl.style.display = "block";
  }

  document.getElementById("modal-prog-fill").style.width = `${pct}%`;
  document.getElementById("modal-pct").textContent = `${pct}%`;
  document.getElementById("modal-fraction").textContent =
    `${prod.quantity}/${prod.maxQuantity}${unit ? " " + unit : ""}`;
  document.getElementById("modal-spent").textContent =
    `${spent}${unit ? " " + unit : ""}`;
  document.getElementById("modal-left").textContent =
    `${left}${unit ? " " + unit : ""}`;

  document.getElementById("modal-rate").textContent = `0${unit}/day`;
}

/* =========================
   Modal events
========================= */
const modalOverlay = document.getElementById("modal-overlay");
if (modalOverlay) {
  modalOverlay.addEventListener("click", (e) => {
    if (e.target.id === "modal-overlay") {
      closeProductModal();
    }
  });
}

const modalConfirmBtn = document.getElementById("modal-confirm");
if (modalConfirmBtn) {
  modalConfirmBtn.addEventListener("click", () => {
    if (!activeProduct) return;

    const unitText = activeProduct.unit ? ` (${activeProduct.unit})` : "";
    const input = prompt(
      `How much did you use for ${activeProduct.name}${unitText}?`,
      "0"
    );

    if (input === null) return;

    const usedAmount = parseFloat(input);

    if (isNaN(usedAmount) || usedAmount < 0) {
      alert("Please enter a valid number.");
      return;
    }

    const newQuantity = activeProduct.quantity - usedAmount;
    const updated = updateProductQuantity(activeProduct.id, newQuantity);

    if (updated) {
      activeProduct = updated;
      fillModal(activeProduct);
      render();
    }

    closeProductModal();
  });
}

const modalRefreshBtn = document.getElementById("modal-refresh");
if (modalRefreshBtn) {
  modalRefreshBtn.addEventListener("click", () => {
    if (!activeProduct) return;

    const fresh = findFreshProduct(activeProduct.id);
    if (fresh) {
      activeProduct = fresh;
      fillModal(activeProduct);
    }

    render();
  });
}

const modalImg = document.getElementById("modal-img");
const modalImgInput = document.getElementById("modal-img-input");

if (modalImg && modalImgInput) {
  modalImg.addEventListener("click", () => {
    modalImgInput.click();
  });

  modalImgInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !activeProduct) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;

      savePhoto(activeProduct.id, dataUrl);
      activeProduct.photo = dataUrl;
      fillModal(activeProduct);
      render();
    };

    reader.readAsDataURL(file);
    e.target.value = "";
  });
}

/* =========================
   Sync events
========================= */
window.addEventListener("focus", render);

window.addEventListener("storage", (e) => {
  if (
    e.key === STORAGE_KEY ||
    e.key === SETTINGS_KEY ||
    e.key === NOTIFICATION_KEY
  ) {
    render();
  }
});

/* =========================
   Init (With Dynamic Theme Checks)
   ========================= */
function initTheme() {
  const settings = loadSettings();
  const darkModeEnabled = settings.preferences.darkMode ?? false;

  if (darkModeEnabled) {
    document.body.classList.add("dark-mode");
  } else {
    document.body.classList.remove("dark-mode");
  }
}

// Fire theme updates before processing render passes
initTheme();
render();

/* ==========================================================================
   GLOBAL RIGHT-CLICK TO DELETE NOTIFICATION FIX
   ========================================================================== */
window.addEventListener("contextmenu", (e) => {
  // 1. Find if the user right-clicked a notification item or something inside it
  const notifItem = e.target.closest(".notif-item");
  if (!notifItem) return; // If they didn't right-click a notification, let the browser behave normally

  // 2. Stop the default browser right-click menu from appearing
  e.preventDefault();

  // 3. Prompt user for deletion confirmation
  if (confirm("Do you want to delete this notification?")) {
    const notifications = loadNotifications();
    const targetText = notifItem.querySelector(".notif-body p")?.textContent;
    const targetTime = notifItem.querySelector(".notif-time")?.textContent;

    // 4. Find the matching notification item by checking text content and timestamp matching keys
    const match = notifications.find(n => n.text === targetText && n.time === targetTime);

    if (match) {
      // Remove it from localStorage
      deleteNotification(match.id);

      // Instantly wipe it off the screen smoothly
      notifItem.remove();
    } else {
      // Fallback matching logic: if the structure differs slightly, delete it directly from UI
      notifItem.remove();
    }
  }
});