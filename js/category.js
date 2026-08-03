const STORAGE_KEY = "pantry-categories";
const NOTIFICATION_KEY = "pantry-notifications";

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

function saveCategories() {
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

function addNotification(text) {
  const notifications = loadNotifications();

  notifications.unshift({
    id: Date.now(),
    text,
    time: new Date().toLocaleString(),
    read: false,
  });

  saveNotifications(notifications);
}

/* =========================
   State
========================= */
let categories = loadCategories();
let selectedCategoryId = categories[0]?.id ?? null;

/* =========================
   DOM refs
========================= */
const emptyState = document.getElementById("empty-state");
const filledState = document.getElementById("filled-state");

const emptySidebarCatList = document.querySelector(".empty-sidebar");
const emptyAddCatBtn = document.querySelector("#empty-state .add-cat-btn");

const filledSidebar = document.querySelector("#filled-state .sidebar");
const grid = document.querySelector("#filled-state .grid");

/* =========================
   Helpers
========================= */
function slugify(name) {
  return (
    name.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "") ||
    `cat-${Date.now()}`
  );
}

function getSelectedCategory() {
  return categories.find((c) => c.id === selectedCategoryId) || null;
}

/* =========================
   Render
========================= */
function render() {
  saveCategories();

  const hasAnyCategories = categories.length > 0;

  emptyState.style.display = hasAnyCategories ? "none" : "block";
  filledState.style.display = hasAnyCategories ? "block" : "none";

  if (!hasAnyCategories) {
    renderEmptySidebar();
    return;
  }

  if (!getSelectedCategory()) {
    selectedCategoryId = categories[0].id;
  }

  renderFilledSidebar();
  renderGrid();
}

function renderEmptySidebar() {
  emptySidebarCatList
    .querySelectorAll(".cat-title")
    .forEach((el) => el.remove());

  categories.forEach((cat) => {
    const div = document.createElement("div");
    div.className = "cat-title";
    div.textContent = cat.name;
    emptySidebarCatList.insertBefore(div, emptyAddCatBtn);
  });
}

function renderFilledSidebar() {
  filledSidebar.querySelectorAll(".cat-group").forEach((el) => el.remove());

  categories.forEach((cat) => {
    const group = document.createElement("div");
    group.className = "cat-group";

    const title = document.createElement("div");
    title.className = "cat-title";
    title.textContent = cat.name;
    title.style.cursor = "pointer";

    if (cat.id === selectedCategoryId) {
      title.style.color = "#222";
      title.style.fontWeight = "700";
    }

    title.addEventListener("click", () => {
      selectedCategoryId = cat.id;
      render();
    });

    title.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      handleDeleteCategory(cat.id, cat.name);
    });

    group.appendChild(title);

    cat.products.forEach((prod) => {
      const item = document.createElement("div");
      item.className = "cat-item";
      item.textContent = prod.name;
      group.appendChild(item);
    });

    filledSidebar.appendChild(group);
  });

  let addCatBtn = filledSidebar.querySelector(".add-cat-btn");
  if (!addCatBtn) {
    addCatBtn = document.createElement("div");
    addCatBtn.className = "add-cat-btn";
    addCatBtn.innerHTML = "<span>+</span> Add Category";
    addCatBtn.style.cursor = "pointer";
    filledSidebar.appendChild(addCatBtn);
    addCatBtn.addEventListener("click", handleAddCategory);
  }
}

function renderGrid() {
  grid.querySelectorAll(".card:not(.add-card)").forEach((el) => el.remove());

  const cat = getSelectedCategory();
  const addCard = grid.querySelector(".add-card");

  if (!cat) return;

  cat.products.forEach((prod) => {
    const card = document.createElement("div");
    card.className = "card";

    const img = document.createElement("div");
    img.className = "card-img";

    if (prod.photo) {
      img.innerHTML = `
        <img
          src="${prod.photo}"
          alt=""
          style="width:100%;height:100%;object-fit:cover;border-radius:10px"
        />
      `;
    } else {
      img.textContent = prod.emoji || "📦";
    }

    const name = document.createElement("div");
    name.className = "card-name";
    name.textContent = prod.name;

    card.appendChild(img);
    card.appendChild(name);

    card.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      handleDeleteProduct(cat.id, prod.id, prod.name);
    });

    grid.insertBefore(card, addCard);
  });
}

/* =========================
   Category actions
========================= */
function handleAddCategory() {
  const name = prompt("New category name:");
  if (!name || !name.trim()) return;

  const trimmedName = name.trim();
  const id = slugify(trimmedName);

  if (categories.some((c) => c.id === id)) {
    alert("A category with that name already exists.");
    return;
  }

  const newCat = {
    id,
    name: trimmedName,
    products: [],
  };

  categories.push(newCat);
  selectedCategoryId = id;

  addNotification(`Category "${newCat.name}" was created.`);
  render();
}

function handleDeleteCategory(categoryId, categoryName) {
  const ok = confirm(`Delete category "${categoryName}" and all its products?`);
  if (!ok) return;

  categories = categories.filter((c) => c.id !== categoryId);

  if (selectedCategoryId === categoryId) {
    selectedCategoryId = categories[0]?.id ?? null;
  }

  addNotification(`Category "${categoryName}" was deleted.`);
  render();
}

/* =========================
   Product actions
========================= */
function handleAddProduct() {
  const cat = getSelectedCategory();
  if (!cat) return;
  openProductModal();
}

function handleDeleteProduct(categoryId, productId, productName) {
  const ok = confirm(`Delete "${productName}"?`);
  if (!ok) return;

  const cat = categories.find((c) => c.id === categoryId);
  if (!cat) return;

  cat.products = cat.products.filter((p) => p.id !== productId);

  addNotification(`${productName} was deleted from ${cat.name}.`);
  render();
}

/* =========================
   Add Product modal
========================= */
const productModalOverlay = document.getElementById("product-modal-overlay");
const productForm = document.getElementById("product-form");
const nameInput = document.getElementById("product-name-input");
const emojiInput = document.getElementById("product-emoji-input");
const qtyInput = document.getElementById("product-qty-input");
const unitInput = document.getElementById("product-unit-input");
const imgInput = document.getElementById("product-img-input");
const photoBox = document.getElementById("pm-photo-box");
const photoEmojiEl = document.getElementById("pm-photo-emoji");
const photoPreviewEl = document.getElementById("pm-photo-preview");

let pendingPhoto = null;

function openProductModal() {
  productForm.reset();
  pendingPhoto = null;

  photoPreviewEl.style.display = "none";
  photoPreviewEl.src = "";
  photoEmojiEl.style.display = "block";
  photoEmojiEl.textContent = "📦";
  emojiInput.value = "";

  productModalOverlay.classList.add("open");
  nameInput.focus();
}

function closeProductModal() {
  productModalOverlay.classList.remove("open");
}

photoBox.addEventListener("click", () => imgInput.click());

imgInput.addEventListener("change", (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    pendingPhoto = reader.result;
    photoPreviewEl.src = pendingPhoto;
    photoPreviewEl.style.display = "block";
    photoEmojiEl.style.display = "none";
  };
  reader.readAsDataURL(file);

  e.target.value = "";
});

emojiInput.addEventListener("input", () => {
  const emoji = emojiInput.value.trim();

  if (emoji) {
    pendingPhoto = null;
    photoPreviewEl.style.display = "none";
    photoEmojiEl.style.display = "block";
    photoEmojiEl.textContent = emoji;
  } else {
    photoEmojiEl.textContent = "📦";
  }
});

document.getElementById("pm-cancel-btn").addEventListener("click", closeProductModal);

productModalOverlay.addEventListener("click", (e) => {
  if (e.target.id === "product-modal-overlay") {
    closeProductModal();
  }
});

productForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const cat = getSelectedCategory();
  if (!cat) return;

  const name = nameInput.value.trim();
  if (!name) return;

  const amount = parseFloat(qtyInput.value);
  if (isNaN(amount) || amount < 0) {
    alert("Please enter a valid amount.");
    return;
  }

  const unit = unitInput.value.trim();
  const emoji = emojiInput.value.trim() || "📦";

  const newProduct = {
    id: `${cat.id}-${Date.now()}`,
    name,
    emoji,
    quantity: amount,
    maxQuantity: amount,
    unit,
    createdAt: Date.now(),
  };

  if (pendingPhoto) {
    newProduct.photo = pendingPhoto;
  }

  cat.products.push(newProduct);

  addNotification(`${newProduct.name} was added to ${cat.name}.`);

  closeProductModal();
  render();
});

/* =========================
   Event wiring
========================= */
emptyAddCatBtn.addEventListener("click", handleAddCategory);

const emptyAddProductCard = document.querySelector("#empty-state .empty-add-card");
if (emptyAddProductCard) {
  emptyAddProductCard.addEventListener("click", () => {
    handleAddCategory();
    if (categories.length > 0) {
      handleAddProduct();
    }
  });
}

const addCard = grid.querySelector(".add-card");
if (addCard) {
  addCard.addEventListener("click", handleAddProduct);
}

/* =========================
   Init
========================= */
render();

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