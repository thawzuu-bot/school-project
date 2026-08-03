// recommend.js

const RAKUTEN_APP_ID = 'YOUR_RAKUTEN_APPLICATION_ID_HERE'; // Replace with your real ID

document.addEventListener('DOMContentLoaded', () => {
  // 1. Fetch the #1 best-selling product for the big "Special Deal" banner
  fetchRakutenBannerDeal();

  // 2. Fetch specific items for the bottom rows (e.g., standard items)
  fetchRakutenProducts('カップヌードル');
});

// FEATURE 1: Fetch the #1 Ranked product on all of Rakuten for the big banner
function fetchRakutenBannerDeal() {
  const bannerLink = document.getElementById('featured-banner-link');
  const bannerContent = document.getElementById('banner-content-target');

  if (!bannerLink || !bannerContent) return;

  // The Ranking API endpoint fetches the top-selling items on Rakuten Ichiba
  const rankingUrl = `https://app.rakuten.co.jp/services/api/IchibaItem/Ranking/20220601?applicationId=${RAKUTEN_APP_ID}&hits=1&formatVersion=2`;

  fetch(rankingUrl)
    .then(response => response.json())
    .then(data => {
      if (data.Items && data.Items.length > 0) {
        const topItem = data.Items[0];
        const title = topItem.itemName;
        const price = topItem.itemPrice;
        const productUrl = topItem.itemUrl;
        const imageUrl = topItem.mediumImageUrls && topItem.mediumImageUrls.length > 0
          ? topItem.mediumImageUrls[0]
          : '';

        // Update the anchor link target directly to the product
        bannerLink.href = productUrl;

        // Change the interior layout of the banner to present the hot item
        bannerContent.innerHTML = `
          <div style="display: flex; align-items: center; gap: 40px; padding: 20px; text-align: left;">
            <img src="${imageUrl}" alt="${title}" style="width: 140px; height: 140px; object-fit: contain; border-radius: 16px; background: #fff; padding: 4px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
            <div>
              <span style="background: #E05555; color: white; padding: 4px 12px; font-size: 12px; font-weight: bold; border-radius: 999px; display: inline-block; margin-bottom: 8px;">
                🔥 #1 TODAY'S BEST SELLER
              </span>
              <h3 style="color: #222; font-size: 18px; font-weight: 600; margin-bottom: 8px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.4;">
                ${title}
              </h3>
              <p style="color: #E05555; font-size: 22px; font-weight: 800; margin: 0;">¥${Number(price).toLocaleString()}</p>
            </div>
          </div>
        `;
      }
    })
    .catch(error => console.error("Error loading Rakuten ranking banner:", error));
}

// FEATURE 2: Fetch the 5 regular product items into your grid row cards
function fetchRakutenProducts(keyword) {
  const container = document.getElementById('product-squares-row');
  if (!container) return;

  container.innerHTML = '<p style="color: #65676B; width: 100%; text-align: center;">Loading live items...</p>';

  const url = `https://app.rakuten.co.jp/services/api/IchibaItem/Search/20170426?applicationId=${RAKUTEN_APP_ID}&keyword=${encodeURIComponent(keyword)}&hits=5&formatVersion=2`;

  fetch(url)
    .then(response => response.json())
    .then(data => {
      container.innerHTML = '';

      if (!data.Items || data.Items.length === 0) {
        container.innerHTML = '<p style="color: #65676B; width: 100%; text-align: center;">No products found.</p>';
        return;
      }

      data.Items.forEach(item => {
        const title = item.itemName;
        const price = item.itemPrice;
        const productUrl = item.itemUrl;
        const imageUrl = item.mediumImageUrls && item.mediumImageUrls.length > 0
          ? item.mediumImageUrls[0]
          : 'https://via.placeholder.com/128';

        const card = document.createElement('a');
        card.className = 'product-square-card';
        card.href = productUrl;
        card.target = '_blank';
        card.style.textDecoration = 'none';

        card.innerHTML = `
          <img src="${imageUrl}" alt="${title}" style="width: 100px; height: 100px; object-fit: contain; border-radius: 12px; margin-bottom: 8px;">
          <span class="product-title" title="${title}">${title}</span>
          <span class="product-price">¥${Number(price).toLocaleString()}</span>
        `;

        container.appendChild(card);
      });
    })
    .catch(error => {
      console.error("Error fetching from Rakuten:", error);
      container.innerHTML = '<p style="color: #E05555; width: 100%; text-align: center;">Failed to connect to Rakuten API.</p>';
    });
}